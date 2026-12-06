import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { BudgetLimits, Transaction, TxInput } from '../types';
import { firestore } from './firebase';
import type { ImportRow } from './csv';
import { validateTx } from './validate';

/*
 * Firestore is the only store. Its offline cache keeps every device working
 * without internet and syncs when the connection comes back.
 *
 * Writes are NOT awaited by the UI: offline, a write's promise only settles once
 * the server confirms. The local cache updates at once, so the list is already right.
 */

const txCol = (uid: string) => collection(firestore(), 'users', uid, 'transactions');
const budgetDoc = (uid: string) => doc(firestore(), 'users', uid, 'settings', 'budgets');

function fromDoc(d: QueryDocumentSnapshot<DocumentData>): Transaction | null {
  const v = d.data();
  const tx: Transaction = {
    id: d.id,
    type: v.type === 'income' ? 'income' : 'expense',
    amount: typeof v.amount === 'number' ? v.amount : 0,
    category: typeof v.category === 'string' ? v.category : '',
    note: typeof v.note === 'string' ? v.note : '',
    date: typeof v.date === 'string' ? v.date : '',
    createdAt: typeof v.createdAt === 'number' ? v.createdAt : 0,
    updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : 0,
  };
  // A broken document is skipped instead of breaking every screen.
  return tx.amount > 0 && tx.date ? tx : null;
}

export interface TxSnapshot {
  items: Transaction[];
  /** Entries saved on this device that the server has not confirmed yet. */
  pending: number;
  fromCache: boolean;
}

/** Live list of entries from Jan 1 of `fromYear` to Dec 31 of `toYear`. */
export function watchYears(
  uid: string,
  fromYear: number,
  toYear: number,
  onData: (s: TxSnapshot) => void,
  onError: (e: Error) => void,
): () => void {
  const q = query(
    txCol(uid),
    where('date', '>=', `${fromYear}-01-01`),
    where('date', '<=', `${toYear}-12-31`),
    orderBy('date', 'desc'),
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      const items: Transaction[] = [];
      let pending = 0;
      snap.docs.forEach((d) => {
        const tx = fromDoc(d);
        if (tx) items.push(tx);
        if (d.metadata.hasPendingWrites) pending++;
      });
      onData({ items, pending, fromCache: snap.metadata.fromCache });
    },
    onError,
  );
}

function guard(input: TxInput): void {
  const bad = validateTx(input);
  if (bad) throw new Error(bad);
}

/** Returns the new id at once; the promise settles when the server has it. */
export function addTx(uid: string, input: TxInput): { id: string; saved: Promise<void> } {
  guard(input);
  const ref = doc(txCol(uid));
  const now = Date.now();
  return { id: ref.id, saved: setDoc(ref, { ...input, createdAt: now, updatedAt: now }) };
}

export function updateTx(uid: string, tx: Transaction, input: TxInput): Promise<void> {
  guard(input);
  return setDoc(doc(txCol(uid), tx.id), { ...input, createdAt: tx.createdAt, updatedAt: Date.now() });
}

export function removeTx(uid: string, id: string): Promise<void> {
  return deleteDoc(doc(txCol(uid), id));
}

/** Puts a deleted entry back exactly as it was (for "ย้อนกลับ"). */
export function restoreTx(uid: string, tx: Transaction): Promise<void> {
  const { id, ...data } = tx;
  return setDoc(doc(txCol(uid), id), data);
}

/**
 * Batches of 400 (Firestore allows 500). Same ids overwrite, so re-importing is safe.
 * All rows are checked before anything is written. The cache has them at once;
 * the promise settles when the server has them.
 */
export function importRows(uid: string, rows: readonly ImportRow[]): Promise<void> {
  rows.forEach(({ id: _id, ...input }) => guard(input));
  const now = Date.now();
  const commits: Promise<void>[] = [];
  for (let i = 0; i < rows.length; i += 400) {
    const batch = writeBatch(firestore());
    rows.slice(i, i + 400).forEach((r, j) => {
      const { id, ...input } = r;
      batch.set(doc(txCol(uid), id), { ...input, createdAt: now + i + j, updatedAt: now });
    });
    commits.push(batch.commit());
  }
  return Promise.all(commits).then(() => undefined);
}

/** Every entry of every year, for export. Reads the server when online, the cache when not. */
export async function allTx(uid: string): Promise<Transaction[]> {
  const snap = await getDocs(query(txCol(uid), orderBy('date', 'desc')));
  return snap.docs.map(fromDoc).filter((t): t is Transaction => t !== null);
}

export function watchBudgets(uid: string, onData: (l: BudgetLimits) => void, onError: (e: Error) => void) {
  return onSnapshot(
    budgetDoc(uid),
    (snap) => {
      const raw = snap.data()?.limits;
      const limits: BudgetLimits = {};
      if (raw && typeof raw === 'object') {
        for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
          if (typeof v === 'number' && v > 0) limits[k] = v;
        }
      }
      onData(limits);
    },
    onError,
  );
}

export function saveBudgets(uid: string, limits: BudgetLimits): Promise<void> {
  return setDoc(budgetDoc(uid), { limits, updatedAt: Date.now() });
}

/** Deletes every entry and setting of this user. Used before deleting the account. */
export async function wipeUser(uid: string): Promise<void> {
  const snap = await getDocs(txCol(uid));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(firestore());
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(budgetDoc(uid));
}
