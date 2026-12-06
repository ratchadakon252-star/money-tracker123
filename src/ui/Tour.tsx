import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import {
  CalendarDays,
  ChartColumnBig,
  ChartPie,
  CircleHelp,
  Lightbulb,
  PencilLine,
  Plus,
  Settings,
  Sparkles,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Mascot, type MascotPose } from './Brand';

const KEY = 'mt.tour.v1';

export function tourDone(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}

function markDone() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode */
  }
}

export interface Step {
  /** Matches data-tour="..." on the element to point at. Missing = a centred card. */
  target?: string;
  /** Skip this step when its target is not on screen (e.g. no entries yet). */
  optional?: boolean;
  title: string;
  text: string;
  pose: MascotPose;
  /** How she moves: wave, lean toward it, peek, little hop, or sit still. */
  act: 'wave' | 'point' | 'peek' | 'hop' | 'rest';
  /** The thing she holds up, matching the part of the app being shown. */
  Prop: LucideIcon;
}

// Every sentence here describes what the app really does today. Change it when the app changes.
export const TOUR: Step[] = [
  {
    title: 'มาดูวิธีใช้กัน',
    text: 'น้องฝนจะพาดูทีละจุด กด ถัดไป เพื่อไปต่อ หรือกด ข้าม ได้เลย',
    pose: 'wave',
    act: 'wave',
    Prop: Sparkles,
  },
  {
    target: 'hero',
    title: 'เงินคงเหลือเดือนนี้',
    text: 'ตัวเลขใหญ่คือรายรับลบรายจ่าย ข้างล่างแยกรายรับกับรายจ่าย และบอกว่าเก็บได้กี่ %',
    pose: 'standing',
    act: 'point',
    Prop: Wallet,
  },
  {
    target: 'month-switch',
    title: 'เปลี่ยนเดือน',
    text: 'กดลูกศรซ้ายเพื่อดูเดือนก่อน กดขวาเพื่อดูเดือนถัดไป',
    pose: 'thinking',
    act: 'peek',
    Prop: CalendarDays,
  },
  {
    target: 'add',
    title: 'จดรายการใหม่',
    text: 'กดปุ่มนี้ เลือก จ่าย หรือ รับ ใส่ยอด เลือกหมวด แล้วกด จด',
    pose: 'jump',
    act: 'hop',
    Prop: Plus,
  },
  {
    target: 'row',
    optional: true,
    title: 'แก้หรือลบรายการ',
    text: 'กดที่รายการเพื่อแก้ไข หรือกด ลบ ถ้าลบผิด กด ย้อนกลับ ที่แถบด้านล่างได้',
    pose: 'standing',
    act: 'point',
    Prop: PencilLine,
  },
  {
    target: 'tips',
    optional: true,
    title: 'คำแนะนำ',
    text: 'คำแนะนำข้อแรกของเดือนนี้ กด ดูสรุปทั้งหมด เพื่อดูทุกข้อ',
    pose: 'thinking',
    act: 'peek',
    Prop: Lightbulb,
  },
  {
    target: 'nav-insights',
    title: 'แท็บสรุป',
    text: 'เลือกเดือนไหนก็ได้ แล้วดูคำแนะนำ กราฟ 6 เดือน และเทียบหมวดกับเดือนก่อน',
    pose: 'thinking',
    act: 'peek',
    Prop: ChartPie,
  },
  {
    target: 'nav-budget',
    title: 'แท็บงบ',
    text: 'ตั้งงบต่อเดือนของแต่ละหมวด วงแหวนจะบอกว่าใช้ไปเท่าไร และเตือนเมื่อใช้ถึง 80%',
    pose: 'standing',
    act: 'point',
    Prop: Target,
  },
  {
    target: 'nav-year',
    title: 'แท็บทั้งปี',
    text: 'กราฟและตารางรายเดือนของทั้งปี กดชื่อเดือนในตารางเพื่อไปดูเดือนนั้น',
    pose: 'sitting',
    act: 'rest',
    Prop: ChartColumnBig,
  },
  {
    target: 'nav-settings',
    title: 'แท็บตั้งค่า',
    text: 'เปลี่ยนธีม แชร์สรุปเดือน ส่งออกหรือนำเข้าไฟล์ CSV และออกจากระบบ',
    pose: 'sitting',
    act: 'rest',
    Prop: Settings,
  },
  {
    target: 'help',
    title: 'ดูวิธีใช้อีกรอบ',
    text: 'กดปุ่ม ? ตรงนี้เมื่อไรก็ได้ น้องฝนจะพาดูใหม่',
    pose: 'sparkle',
    act: 'hop',
    Prop: CircleHelp,
  },
];

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** The first visible element with this data-tour name (phone and desktop may differ). */
function find(name: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/** Steps that can be shown right now: optional ones whose target is missing are left out. */
function visibleSteps(): Step[] {
  return TOUR.filter((s) => !s.optional || (s.target !== undefined && find(s.target) !== null));
}

export type Placement = 'below' | 'above' | 'dock';

/**
 * Where the card goes: under the target if it fits, else over it,
 * else docked to the bottom of the screen (a target taller than the screen).
 */
export function place(box: Box, cardH: number, vh: number, gap = 14, margin = 10): Placement {
  if (box.top + box.height + gap + cardH + margin <= vh) return 'below';
  if (box.top - gap - cardH - margin >= 0) return 'above';
  return 'dock';
}

export function Tour({ onClose, startAt = 0 }: { onClose: () => void; startAt?: number }) {
  // Which optional steps apply is only known once the screen is on the page,
  // so the list is settled right after mount (the tour can mount together with the screen).
  const [steps, setSteps] = useState<Step[]>(TOUR);
  const [i, setI] = useState(startAt);
  useLayoutEffect(() => {
    const ready = visibleSteps();
    setSteps(ready);
    setI((cur) => Math.min(cur, ready.length - 1));
  }, []);
  const [box, setBox] = useState<Box | null>(null);
  const [cardH, setCardH] = useState(200);
  const card = useRef<HTMLDivElement>(null);
  const step = steps[i]!;
  const last = i === steps.length - 1;

  const measure = useCallback(() => {
    const el = step.target ? find(step.target) : null;
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    const pad = 6;
    const next = { top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
    setBox((b) =>
      b && b.top === next.top && b.left === next.left && b.width === next.width && b.height === next.height ? b : next,
    );
  }, [step.target]);

  useLayoutEffect(() => {
    const el = step.target ? find(step.target) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      // Bring it on screen, leaving room for the card.
      if (r.top < 70 || r.bottom > window.innerHeight - 70) el.scrollIntoView({ block: 'center' });
    }
    measure();
  }, [measure, step.target]);

  // Re-measure when anything moves: scroll, resize, list loading, charts drawing.
  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    ro?.observe(document.body);
    const el = step.target ? find(step.target) : null;
    if (el) ro?.observe(el);
    // Fonts and images can still shift things for a moment after a step opens.
    const t1 = window.setTimeout(measure, 150);
    const t2 = window.setTimeout(measure, 600);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      ro?.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [measure, step.target]);

  useLayoutEffect(() => {
    const h = card.current?.offsetHeight;
    if (h && h !== cardH) setCardH(h);
  });

  useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, [i]);

  const close = () => {
    markDone();
    onClose();
  };

  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const cardW = Math.min(340, vw - 24);
  let style: CSSProperties = {};
  let side: Placement | null = null;
  let caretX = 0;
  // She turns to face what she is showing.
  let facesLeft = false;
  if (box) {
    const left = Math.min(Math.max(12, box.left + box.width / 2 - cardW / 2), vw - cardW - 12);
    side = place(box, cardH, vh);
    style =
      side === 'below'
        ? { top: box.top + box.height + 14, left, width: cardW }
        : side === 'above'
          ? { top: box.top - 14 - cardH, left, width: cardW }
          : { bottom: 12, left, width: cardW };
    const targetX = box.left + box.width / 2;
    caretX = Math.min(Math.max(20, targetX - left), cardW - 20);
    facesLeft = targetX < left + 60;
  }
  const Prop = step.Prop;

  return (
    <div
      className="tour"
      role="dialog"
      aria-modal="true"
      aria-label="สอนใช้งาน"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight' && !last) setI(i + 1);
        if (e.key === 'ArrowLeft' && i > 0) setI(i - 1);
      }}
    >
      {box ? (
        <div className="tour-hole" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} />
      ) : (
        <div className="tour-dim" />
      )}

      <div
        ref={card}
        tabIndex={-1}
        key={i}
        className={`tour-card ${box ? '' : 'tour-center'} ${side && side !== 'dock' ? `tour-${side}` : ''}`}
        style={{ ...style, '--caret': `${caretX}px` } as CSSProperties}
      >
        <div className="tour-row">
          <span className={`tour-buddy act-${step.act} ${facesLeft ? 'face-left' : ''}`} aria-hidden="true">
            <Mascot pose={step.pose} size={84} className="tour-mascot" />
            <span className="tour-prop">
              <Prop size={16} />
            </span>
          </span>
          <div>
            <p className="tour-count">
              {i + 1}/{steps.length}
            </p>
            <h2 className="tour-title">{step.title}</h2>
          </div>
        </div>
        <p className="tour-text">{step.text}</p>
        <div className="tour-btns">
          <button type="button" className="link" onClick={close}>
            {last ? 'ปิด' : 'ข้าม'}
          </button>
          <div className="row-gap">
            {i > 0 && (
              <button type="button" className="btn btn-quiet" onClick={() => setI(i - 1)}>
                ย้อน
              </button>
            )}
            <button type="button" className="btn btn-main" onClick={() => (last ? close() : setI(i + 1))}>
              {last ? 'เข้าใจแล้ว' : 'ถัดไป'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
