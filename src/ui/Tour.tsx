import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import {
  CalendarDays,
  ChartColumnBig,
  ChartPie,
  CircleHelp,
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

interface Step {
  /** Matches data-tour="..." on the element to point at. Missing = a centred card. */
  target?: string;
  title: string;
  text: string;
  pose: MascotPose;
  /** How she moves: wave, lean toward it, peek, little hop, or sit still. */
  act: 'wave' | 'point' | 'peek' | 'hop' | 'rest';
  /** The thing she holds up, matching the part of the app being shown. */
  Prop: LucideIcon;
}

export const TOUR: Step[] = [
  { title: 'มาดูวิธีใช้กัน', text: 'น้องฝนจะพาดูทีละจุด ใช้เวลาไม่ถึงนาที', pose: 'wave', act: 'wave', Prop: Sparkles },
  { target: 'hero', title: 'เงินคงเหลือ', text: 'ตัวเลขใหญ่คือเงินที่เหลือเดือนนี้ ข้างล่างคือรายรับกับรายจ่าย', pose: 'standing', act: 'point', Prop: Wallet },
  { target: 'month-switch', title: 'ดูเดือนอื่น', text: 'กดลูกศรซ้ายขวาเพื่อย้อนดูเดือนก่อนๆ', pose: 'thinking', act: 'peek', Prop: CalendarDays },
  { target: 'add', title: 'จดรายการ', text: 'กดปุ่มนี้ ใส่ยอด เลือกหมวด แล้วกดจด กดรายการเดิมเพื่อแก้หรือลบได้', pose: 'jump', act: 'hop', Prop: Plus },
  { target: 'nav-insights', title: 'สรุปและคำแนะนำ', text: 'เลือกเดือนไหนก็ได้ น้องฝนจะสรุปให้ว่าควรปรับอะไร พร้อมกราฟ 6 เดือน', pose: 'thinking', act: 'peek', Prop: ChartPie },
  { target: 'nav-budget', title: 'ตั้งงบ', text: 'ตั้งงบแต่ละหมวด แอปจะบอกเมื่อใกล้เกิน', pose: 'standing', act: 'point', Prop: Target },
  { target: 'nav-year', title: 'ทั้งปี', text: 'สรุปทั้งปีเป็นกราฟและตาราง กดชื่อเดือนเพื่อดูรายละเอียด', pose: 'sitting', act: 'rest', Prop: ChartColumnBig },
  { target: 'nav-settings', title: 'ตั้งค่า', text: 'เปลี่ยนธีม แชร์สรุปเข้า LINE และส่งออกเป็น Excel', pose: 'sitting', act: 'rest', Prop: Settings },
  { target: 'help', title: 'ลืมก็กดตรงนี้', text: 'กดปุ่ม ? เมื่อไรก็ได้ เพื่อดูสอนใช้อีกรอบ', pose: 'sparkle', act: 'hop', Prop: CircleHelp },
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

export function Tour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = TOUR[i]!;
  const last = i === TOUR.length - 1;

  const measure = useCallback(() => {
    const el = step.target ? find(step.target) : null;
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    const pad = 6;
    setBox({ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 });
  }, [step.target]);

  useLayoutEffect(() => {
    const el = step.target ? find(step.target) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 60) el.scrollIntoView({ block: 'center' });
    }
    measure();
  }, [measure, step.target]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  useEffect(() => {
    card.current?.focus();
  }, [i]);

  const close = () => {
    markDone();
    onClose();
  };

  // Card goes below the target when there is room, otherwise above it.
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const cardW = Math.min(340, vw - 24);
  let style: CSSProperties = {};
  let side: 'below' | 'above' | null = null;
  let caretX = 0;
  // She turns to face what she is showing.
  let facesLeft = false;
  if (box) {
    const below = box.top + box.height + 14;
    const left = Math.min(Math.max(12, box.left + box.width / 2 - cardW / 2), vw - cardW - 12);
    side = below + 230 < vh ? 'below' : 'above';
    style = side === 'below' ? { top: below, left, width: cardW } : { bottom: vh - box.top + 14, left, width: cardW };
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
        className={`tour-card ${box ? '' : 'tour-center'} ${side ? `tour-${side}` : ''}`}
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
              {i + 1}/{TOUR.length}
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
