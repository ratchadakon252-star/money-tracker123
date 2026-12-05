import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { categoryOf } from './categories';
import { aiModel, firebaseApp } from './firebase';
import { monthLabel } from './dates';
import type { CategoryTotal, Totals } from './summary';

export interface Advice {
  summary: string;
  tips: string[];
}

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

  const res = await model.generateContent(prompt);
  const parsed: unknown = JSON.parse(res.response.text());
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
