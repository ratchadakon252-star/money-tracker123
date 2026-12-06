import type { Category, TxType } from '../types';

// Ids are stored in Firestore; never rename them. Names and colours are display only.
export const CATEGORIES: readonly Category[] = [
  { id: 'food', name: 'อาหาร', type: 'expense', color: '#EA580C' },
  { id: 'transport', name: 'เดินทาง', type: 'expense', color: '#2563EB' },
  { id: 'shopping', name: 'ซื้อของ', type: 'expense', color: '#DB2777' },
  { id: 'home', name: 'บ้าน ค่าน้ำค่าไฟ', type: 'expense', color: '#7C3AED' },
  { id: 'phone', name: 'โทรศัพท์ เน็ต', type: 'expense', color: '#0891B2' },
  { id: 'health', name: 'สุขภาพ', type: 'expense', color: '#DC2626' },
  { id: 'fun', name: 'เที่ยว บันเทิง', type: 'expense', color: '#CA8A04' },
  { id: 'family', name: 'ครอบครัว', type: 'expense', color: '#C2410C' },
  { id: 'study', name: 'เรียน', type: 'expense', color: '#4F46E5' },
  { id: 'work', name: 'ต้นทุนงาน', type: 'expense', color: '#475569' },
  { id: 'other-out', name: 'อื่นๆ', type: 'expense', color: '#64748B' },

  { id: 'salary', name: 'เงินเดือน', type: 'income', color: '#1D4ED8' },
  { id: 'sales', name: 'ขายของ', type: 'income', color: '#059669' },
  { id: 'commission', name: 'ค่าคอม', type: 'income', color: '#0F766E' },
  { id: 'extra', name: 'งานเสริม', type: 'income', color: '#0369A1' },
  { id: 'gift', name: 'ได้รับมา', type: 'income', color: '#BE185D' },
  { id: 'other-in', name: 'อื่นๆ', type: 'income', color: '#64748B' },
];

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export const OTHER_ID: Record<TxType, string> = { expense: 'other-out', income: 'other-in' };

export function categoriesOf(type: TxType): Category[] {
  return CATEGORIES.filter((c) => c.type === type);
}

/** Unknown ids (old data, a removed category) fall back to "อื่นๆ" instead of crashing the list. */
export function categoryOf(id: string, type: TxType): Category {
  const found = byId.get(id);
  if (found && found.type === type) return found;
  return byId.get(OTHER_ID[type])!;
}

export function isCategoryFor(id: string, type: TxType): boolean {
  return byId.get(id)?.type === type;
}

/** Matches an id or a Thai name, for CSV files typed by hand. */
export function findCategory(value: string, type: TxType): Category | undefined {
  const v = value.trim();
  const exact = byId.get(v);
  if (exact && exact.type === type) return exact;
  return CATEGORIES.find((c) => c.type === type && c.name === v);
}
