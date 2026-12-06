import { useEffect, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, type User } from 'firebase/auth';
import type { BudgetLimits, Transaction } from '../types';
import { firebaseAuth } from '../lib/firebase';
import { watchBudgets, watchYears } from '../lib/repo';

export type AuthState = { status: 'loading' } | { status: 'out' } | { status: 'in'; user: User };

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  useEffect(() => {
    const auth = firebaseAuth();
    // Finishes a Google sign-in that went through a full-page redirect. Errors show on the sign-in page.
    getRedirectResult(auth).catch(() => undefined);
    return onAuthStateChanged(auth, (user) => setState(user ? { status: 'in', user } : { status: 'out' }));
  }, []);
  return state;
}

export interface YearData {
  items: Transaction[];
  pending: number;
  loading: boolean;
  error: string | null;
}

/** This year and last year, so "vs last month" and 6-month trends work in January too. */
export function useYear(uid: string, year: number): YearData {
  const [data, setData] = useState<YearData>({ items: [], pending: 0, loading: true, error: null });
  useEffect(() => {
    setData({ items: [], pending: 0, loading: true, error: null });
    return watchYears(
      uid,
      year - 1,
      year,
      (s) => setData({ items: s.items, pending: s.pending, loading: false, error: null }),
      (e) => setData((d) => ({ ...d, loading: false, error: e.message })),
    );
  }, [uid, year]);
  return data;
}

export function useBudgets(uid: string): BudgetLimits {
  const [limits, setLimits] = useState<BudgetLimits>({});
  useEffect(() => watchBudgets(uid, setLimits, () => undefined), [uid]);
  return limits;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
