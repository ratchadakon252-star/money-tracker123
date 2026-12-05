import type { Category, TxType } from '../types';

export const CATEGORIES: readonly Category[] = [
  { id: 'food', name: 'อาหาร', type: 'expense', color: '#c8553d' },
  { id: 'transport', name: 'เดินทาง', type: 'expense', color: '#2f6690' },
  { id: 'shopping', name: 'ซื้อของ', type: 'expense', color: '#b5838d' },
  { id: 'home', name: 'บ้าน ค่าน้ำค่าไฟ', type: 'expense', color: '#6d597a' },
  { id: 'phone', name: 'โทรศัพท์ เน็ต', type: 'expense', color: '#3a7d7c' },
  { id: 'health', name: 'สุขภาพ', type: 'expense', color: '#588157' },
  { id: 'fun', name: 'เที่ยว บันเทิง', type: 'expense', color: '#e09f3e' },
  { id: 'family', name: 'ครอบครัว', type: 'expense', color: '#9c6644' },
  { id: 'study', name: 'เรียน', type: 'expense', color: '#457b9d' },
  { id: 'work', name: 'ต้นทุนงาน', type: 'expense', color: '#7f5539' },
  { id: 'other-out', name: 'อื่นๆ', type: 'expense', color: '#8d8d8d' },

  { id: 'salary', name: 'เงินเดือน', type: 'income', color: '#1f5c4a' },
  { id: 'sales', name: 'ขายของ', type: 'income', color: '#2d6a4f' },
  { id: 'commission', name: 'ค่าคอม', type: 'income', color: '#40916c' },
  { id: 'extra', name: 'งานเสริม', type: 'income', color: '#52796f' },
  { id: 'gift', name: 'ได้รับมา', type: 'income', color: '#74a57f' },
  { id: 'other-in', name: 'อื่นๆ', type: 'income', color: '#8d8d8d' },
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
