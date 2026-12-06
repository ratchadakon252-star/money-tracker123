/*
 * Answers to the two welcome questions. Kept on this device only:
 * nothing about a person's job is sent anywhere.
 */

export interface Choice {
  id: string;
  label: string;
}

export const OCCUPATIONS: readonly Choice[] = [
  { id: 'employee', label: 'พนักงานบริษัท' },
  { id: 'government', label: 'ข้าราชการ / รัฐวิสาหกิจ' },
  { id: 'business', label: 'ค้าขาย / ธุรกิจส่วนตัว' },
  { id: 'online', label: 'ขายของออนไลน์' },
  { id: 'freelance', label: 'ฟรีแลนซ์' },
  { id: 'student', label: 'นักเรียน / นักศึกษา' },
  { id: 'retired', label: 'เกษียณ / แม่บ้าน พ่อบ้าน' },
];

export const GOALS: readonly Choice[] = [
  { id: 'save', label: 'อยากเก็บเงินให้ได้มากขึ้น' },
  { id: 'control', label: 'คุมรายจ่ายไม่ให้เกินงบ' },
  { id: 'track', label: 'อยากรู้ว่าเงินหายไปไหน' },
  { id: 'debt', label: 'วางแผนใช้หนี้' },
  { id: 'business', label: 'แยกเงินร้านกับเงินส่วนตัว' },
];

export const OTHER = 'other';
export const SKIP = 'skip';

export interface Answer {
  /** A choice id, OTHER (then `text` is set) or SKIP. */
  id: string;
  text?: string;
}

export interface Profile {
  occupation: Answer;
  goal: Answer;
  answeredAt: number;
}

const KEY = 'mt.profile.v1';

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    if (!p.occupation?.id || !p.goal?.id) return null;
    return p as Profile;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode: we just ask again next time */
  }
}

export function answerLabel(a: Answer, list: readonly Choice[]): string {
  if (a.id === SKIP) return 'ไม่ระบุ';
  if (a.id === OTHER) return a.text?.trim() || 'อื่นๆ';
  return list.find((c) => c.id === a.id)?.label ?? 'ไม่ระบุ';
}

/** One short line on the overview that fits the goal. null = say nothing. */
export function goalHint(goal: Answer | undefined, rate: number | null, budgetRatio: number | null): string | null {
  switch (goal?.id) {
    case 'save':
      return rate === null ? null : `เป้าหมาย: เก็บเงิน · เดือนนี้เก็บได้ ${Math.round(rate * 100)}%`;
    case 'control':
      return budgetRatio === null ? 'เป้าหมาย: คุมรายจ่าย · ลองตั้งงบในแท็บงบ' : `เป้าหมาย: คุมรายจ่าย · ใช้งบไป ${Math.round(budgetRatio * 100)}%`;
    case 'track':
      return 'เป้าหมาย: รู้ว่าเงินไปไหน · ดูวงกลมด้านล่าง';
    case 'debt':
      return 'เป้าหมาย: ใช้หนี้ · จดค่างวดเป็นหมวดครอบครัวหรืออื่นๆ';
    case 'business':
      return 'เป้าหมาย: แยกเงินร้าน · จดรายจ่ายร้านเป็นหมวดต้นทุนงาน';
    default:
      return null;
  }
}
