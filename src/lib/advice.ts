import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { categoryOf } from './categories';
import { aiModel, firebaseApp } from './firebase';
import { monthLabel } from './dates';
import type { CategoryTotal, Totals } from './summary';

export interface Advice {
  summary: string;
  tips: string[];
}

/** Free-tier models from the Firebase AI Logic list, newest first. */
const FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];

function modelChain(): string[] {
  return [aiModel, ...FALLBACK_MODELS.filter((m) => m !== aiModel)];
}

export type AdviceError = 'setup' | 'model' | 'quota' | 'offline' | 'appcheck' | 'other';

/** Sorts a Firebase AI error into something we can tell the user plainly. */
export function adviceError(e: unknown): AdviceError {
  const raw = `${(e as { code?: unknown })?.code ?? ''} ${(e as { message?: unknown })?.message ?? ''} ${JSON.stringify(
    (e as { customErrorData?: unknown })?.customErrorData ?? '',
  )}`.toLowerCase();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  if (/network|failed to fetch|fetch-error/.test(raw) && !/40\d/.test(raw)) return 'offline';
  if (/app.?check|appcheck/.test(raw)) return 'appcheck';
  if (/api-not-enabled|service_disabled|has not been used|is disabled|firebasevertexai|firebaseml|permission_denied|403/.test(raw))
    return 'setup';
  if (/not.?found|404|is not supported|unsupported model|invalid model/.test(raw)) return 'model';
  if (/quota|429|resource_exhausted|rate/.test(raw)) return 'quota';
  return 'other';
}

export const ADVICE_ERROR_TEXT: Record<AdviceError, string> = {
  setup: 'ยังไม่ได้เปิด AI ในโปรเจกต์ Firebase: ไปที่ Firebase console > AI Logic > Get started แล้วเลือก Gemini Developer API',
  model: 'โมเดล AI ที่ตั้งไว้ใช้ไม่ได้ ลองลบค่า VITE_AI_MODEL ออก',
  quota: 'วันนี้ใช้ AI ครบโควตาฟรีแล้ว ลองใหม่พรุ่งนี้',
  offline: 'ไม่มีเน็ต ต่อเน็ตแล้วลองใหม่',
  appcheck: 'App Check บล็อกอยู่ เช็ก VITE_APPCHECK_SITE_KEY หรือปิดการบังคับ App Check ของ AI Logic',
  other: 'ตอนนี้ AI ตอบไม่ได้ ลองใหม่ภายหลัง',
};

const schema = Schema.object({
  properties: {
    summary: Schema.string(),
    tips: Schema.array({ items: Schema.string() }),
  },
});

/**
 * Only totals per category are sent. Notes and single entries stay on the device.
 * No made-up fallback: if the AI fails, the user sees that it failed.
 */
export async function getAdvice(month: string, t: Totals, cats: CategoryTotal[]): Promise<Advice> {
  const ai = getAI(firebaseApp(), { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: aiModel,
    generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.4 },
  });

  const baht = (s: number) => (s / 100).toFixed(2);
  const lines = cats.slice(0, 8).map((c) => `- ${categoryOf(c.category, 'expense').name}: ${baht(c.amount)} บาท`);
  const prompt = [
    `สรุปเงินเดือน${monthLabel(month)} ของผู้ใช้คนหนึ่ง`,
    `รายรับ ${baht(t.income)} บาท, รายจ่าย ${baht(t.expense)} บาท, เหลือ ${baht(t.net)} บาท`,
    'รายจ่ายแยกหมวด:',
    ...lines,
    '',
    'ตอบเป็นภาษาไทยง่ายๆ เหมือนเพื่อนคุยกัน ไม่ต้องชม ไม่ต้องใส่อีโมจิ',
    'summary: 1-2 ประโยค บอกว่าเดือนนี้เงินเป็นอย่างไร อ้างตัวเลขจริง',
    'tips: 2-3 ข้อ ทำได้จริงในเดือนหน้า อิงจากหมวดที่จ่ายเยอะ ข้อละไม่เกิน 1 ประโยค',
    'ห้ามแนะนำการลงทุนเฉพาะตัว ห้ามเดาข้อมูลที่ไม่มี',
  ].join('\n');

  // Try the chosen model first. If that model name is not offered on this project,
  // fall back to the other free-tier ones before giving up.
  let lastErr: unknown = null;
  let text: string | null = null;
  for (const name of modelChain()) {
    const m = name === aiModel ? model : getGenerativeModel(ai, { model: name, generationConfig: model.generationConfig });
    try {
      text = (await m.generateContent(prompt)).response.text();
      break;
    } catch (e) {
      lastErr = e;
      if (adviceError(e) !== 'model') break;
    }
  }
  if (text === null) throw lastErr ?? new Error('no-model');
  const parsed: unknown = JSON.parse(text);
  if (
    typeof parsed !== 'object' || parsed === null ||
    typeof (parsed as Advice).summary !== 'string' ||
    !Array.isArray((parsed as Advice).tips)
  ) {
    throw new Error('bad-ai-response');
  }
  const a = parsed as Advice;
  return {
    summary: a.summary.slice(0, 400),
    tips: a.tips.filter((x): x is string => typeof x === 'string').slice(0, 3).map((x) => x.slice(0, 200)),
  };
}
