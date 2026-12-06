import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Transaction } from '../types';
import { answerLabel, GOALS, goalHint, OCCUPATIONS, OTHER, SKIP } from '../lib/profile';
import { InsightsScreen } from './InsightsScreen';
import { Onboarding } from './Onboarding';
import { AuthScreen } from './AuthScreen';
import { SLIDES, Welcome } from './Welcome';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { place, TOUR } from '../ui/Tour';
import { Scene } from '../ui/Scenes';
import { MonthScreen } from './MonthScreen';
import { YearScreen } from './YearScreen';

// Smoke tests: every screen renders with real-looking data and with none, without throwing.

let n = 0;
const tx = (p: Partial<Transaction>): Transaction => ({
  id: `t${++n}`,
  type: 'expense',
  amount: 12000,
  category: 'food',
  note: '',
  date: '2026-12-05',
  createdAt: n,
  updatedAt: n,
  ...p,
});

const items: Transaction[] = [
  tx({ type: 'income', category: 'salary', amount: 3000000, date: '2026-12-01' }),
  tx({ category: 'transport', amount: 4500, date: '2026-12-02', note: 'BTS' }),
  tx({ category: 'food', amount: 8900, date: '2026-12-05' }),
  tx({ category: 'nope-old-id', amount: 100, date: '2026-12-05' }),
  tx({ type: 'income', category: 'sales', amount: 150000, date: '2026-11-10' }),
  tx({ category: 'shopping', amount: 99000, date: '2026-11-11' }),
  tx({ category: 'food', amount: 5000, date: '2025-12-31' }),
];

const noop = () => undefined;

describe('welcome questions', () => {
  it('shows the first question with other and skip', () => {
    const html = renderToString(<Onboarding onDone={noop} />);
    expect(html).toContain('ตอนนี้ทำงานอะไรอยู่');
    expect(html).toContain('อื่นๆ');
    expect(html).toContain('ไม่ระบุ');
    expect(html).toContain('จดตังค์');
    expect(html).toContain('/mascot/thinking.png');
  });
  it('welcome slides list every feature and start on the first', () => {
    const html = renderToString(<Welcome onDone={noop} />);
    for (const s of SLIDES) expect(html).toContain(s.title);
    expect(html).toContain('ยินดีต้อนรับสู่จดตังค์');
    expect(html).toContain('ถัดไป');
    expect(SLIDES.length).toBeGreaterThanOrEqual(4);
  });
  it('sign-in page has Google, email and the mascot', () => {
    const html = renderToString(<AuthScreen />);
    expect(html).toContain('เข้าด้วย Google');
    expect(html).toContain('สมัครใหม่');
    expect(html).toContain('/mascot/wave.png');
  });
  it('every welcome slide has a scene with น้องฝน in it', () => {
    const poses: Record<string, string> = {
      hello: 'hero.jpg',
      add: 'wave.png',
      charts: 'thinking.png',
      budget: 'standing.png',
      devices: 'sitting.png',
      ready: 'jump.png',
    };
    for (const s of SLIDES) {
      const html = renderToString(<Scene id={s.scene} />);
      expect(html).toContain(`/mascot/${poses[s.scene]}`);
      expect(html).toContain('aria-hidden="true"');
    }
  });
  it('every tour step has a pose, an action and a prop', () => {
    for (const s of TOUR) {
      expect(s.pose).toBeTruthy();
      expect(['wave', 'point', 'peek', 'hop', 'rest']).toContain(s.act);
      expect(s.Prop).toBeTruthy();
    }
  });
  it('every tour target exists in the app markup', () => {
    const html =
      renderToString(
        <MonthScreen
          month="2026-12"
          onMonth={noop}
          items={items}
          loading={false}
          limits={{}}
          onAdd={noop}
          onEdit={noop}
          onBudgets={noop}
          onTips={noop}
        />,
      ) + readFileSync(join(__dirname, '../App.tsx'), 'utf8');
    for (const s of TOUR) {
      if (!s.target) continue;
      const literal = `data-tour="${s.target}"`;
      const nav = s.target.startsWith('nav-') && html.includes('data-tour={`nav-${t.id}`}') && html.includes(`id: '${s.target.slice(4)}'`);
      expect(html.includes(literal) || nav, s.target).toBe(true);
    }
  });
  it('tour card goes below, above, or docks when the target is too tall', () => {
    expect(place({ top: 100, left: 0, width: 100, height: 50 }, 200, 800)).toBe('below');
    expect(place({ top: 700, left: 0, width: 100, height: 60 }, 200, 800)).toBe('above');
    expect(place({ top: 20, left: 0, width: 100, height: 760 }, 200, 800)).toBe('dock');
  });
  it('labels answers', () => {
    expect(answerLabel({ id: 'freelance' }, OCCUPATIONS)).toBe('ฟรีแลนซ์');
    expect(answerLabel({ id: OTHER, text: ' ไรเดอร์ ' }, OCCUPATIONS)).toBe('ไรเดอร์');
    expect(answerLabel({ id: OTHER, text: '' }, OCCUPATIONS)).toBe('อื่นๆ');
    expect(answerLabel({ id: SKIP }, GOALS)).toBe('ไม่ระบุ');
    expect(goalHint({ id: 'save' }, 0.25, null)).toContain('25%');
    expect(goalHint({ id: SKIP }, 0.25, null)).toBeNull();
  });
});

describe('screens render', () => {
  it.each([
    ['with data', items],
    ['empty', []],
  ])('MonthScreen %s', (_n, list) => {
    const html = renderToString(
      <MonthScreen
        month="2026-12"
        onMonth={noop}
        items={list}
        loading={false}
        limits={{ food: 10000, transport: 2000 }}
        onAdd={noop}
        onEdit={noop}
        onBudgets={noop}
        onTips={noop}
      />,
    );
    expect(html).toContain('ธันวาคม 2569');
    expect(html).toContain('คงเหลือเดือนนี้');
    // Money left comes before the income/expense tiles.
    expect(html.indexOf('hero-net')).toBeLessThan(html.indexOf('hero-split'));
    if (list.length) {
      expect(html).toContain('มากกว่าเดือนก่อน');
      expect(html).toContain('เกินงบ');
      expect(html).toContain('BTS');
    } else expect(html).toContain('เดือนนี้ยังไม่มีรายการ');
  });

  it.each([
    ['with data', items],
    ['empty', []],
  ])('YearScreen %s', (_n, list) => {
    const html = renderToString(<YearScreen year={2026} onYear={noop} items={list} onPickMonth={noop} />);
    expect(html).toContain('ปี 2569');
    if (list.length) expect(html).toContain('ตารางรายเดือน');
  });

  it.each([
    ['with data', items],
    ['empty', []],
  ])('InsightsScreen %s', (_n, list) => {
    const html = renderToString(<InsightsScreen month="2026-12" onMonth={noop} items={list} limits={{}} />);
    if (list.length) {
      expect(html).toContain('เทียบหมวดกับเดือนก่อน');
      expect(html).toContain('น้องฝนสรุปให้');
      expect(html).toContain('เดินทาง');
    } else expect(html).toContain('ยังไม่มีข้อมูล');
  });
});
