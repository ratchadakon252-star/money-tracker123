import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Brand, Mascot, type MascotPose } from '../ui/Brand';

const KEY = 'mt.welcome.v1';

export function welcomeSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode: shown again next visit */
  }
}

interface Slide {
  pose: MascotPose | 'hero';
  title: string;
  text: string;
  points?: string[];
}

export const SLIDES: Slide[] = [
  {
    pose: 'hero',
    title: 'ยินดีต้อนรับสู่จดตังค์',
    text: 'สวัสดีค่ะ น้องฝนเอง จะมาช่วยดูแลเงินในกระเป๋าให้นะ',
  },
  {
    pose: 'wave',
    title: 'จดเงินได้ในไม่กี่วินาที',
    text: 'กดปุ่ม + ใส่ยอด เลือกหมวด แค่นั้นก็จดเสร็จ',
    points: ['แยกรายรับ รายจ่าย', 'มีหมวดพร้อมไอคอน', 'ใส่โน้ตได้'],
  },
  {
    pose: 'thinking',
    title: 'รู้ว่าเงินไปไหน',
    text: 'มีกราฟวงกลม กราฟรายวัน และกราฟเงินเก็บโตขึ้น',
    points: ['เทียบกับเดือนก่อน', 'ดูว่าวันไหนจ่ายเยอะ', 'สรุปทั้งปีเป็นตาราง'],
  },
  {
    pose: 'standing',
    title: 'ตั้งงบ ไม่ให้เงินบานปลาย',
    text: 'ตั้งว่าแต่ละหมวดใช้ได้เท่าไร แอปจะบอกเมื่อใกล้เกิน',
    points: ['วงแหวนบอกว่าใช้ไปเท่าไร', 'บอกว่าใช้ได้อีกวันละเท่าไร'],
  },
  {
    pose: 'sitting',
    title: 'ใช้ได้ทุกเครื่อง',
    text: 'มือถือกับคอมเห็นข้อมูลเดียวกัน ไม่มีเน็ตก็ยังจดได้',
    points: ['ข้อมูลเป็นของคุณคนเดียว', 'ส่งออกเป็น Excel ได้'],
  },
  {
    pose: 'sparkle',
    title: 'พร้อมแล้ว ไปเริ่มกันเลย',
    text: 'ตอบคำถามสั้นๆ 2 ข้อ แล้วเข้าระบบ ก็ใช้ได้เลย',
  },
];

/** Swipe or tap through what the app does, then "เริ่มต้นใช้งาน". */
export function Welcome({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const last = i === SLIDES.length - 1;

  // Keep the dots in step when the user swipes instead of tapping.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const n = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
      setI((cur) => (cur === n ? cur : Math.min(SLIDES.length - 1, Math.max(0, n))));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const go = (n: number) => {
    const el = track.current;
    const to = Math.min(SLIDES.length - 1, Math.max(0, n));
    setI(to);
    el?.scrollTo({ left: to * el.clientWidth, behavior: 'smooth' });
  };

  const finish = () => {
    markSeen();
    onDone();
  };

  return (
    <div
      className="welcome"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowLeft') go(i - 1);
      }}
    >
      <header className="welcome-top">
        <Brand />
        {!last && (
          <button type="button" className="link welcome-skip" onClick={finish}>
            ข้าม
          </button>
        )}
      </header>

      <div className="welcome-track" ref={track} aria-roledescription="carousel" aria-label="แนะนำแอป">
        {SLIDES.map((s, n) => (
          <section
            key={n}
            className="welcome-slide"
            aria-roledescription="slide"
            aria-label={`${n + 1} จาก ${SLIDES.length}`}
            aria-hidden={n !== i}
          >
            <div className={`welcome-art ${s.pose === 'hero' ? 'welcome-art-hero' : ''}`}>
              {s.pose === 'hero' ? (
                <img src="/mascot/hero.jpg" alt="" width={240} height={240} className="welcome-hero-img" />
              ) : (
                <Mascot pose={s.pose} size={230} />
              )}
            </div>
            <div className="welcome-copy">
              <h1>{s.title}</h1>
              <p>{s.text}</p>
              {s.points && (
                <ul className="welcome-points">
                  {s.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      <footer className="welcome-foot">
        <div className="welcome-dots" role="tablist" aria-label="เลือกหน้า">
          {SLIDES.map((_, n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={n === i}
              aria-label={`หน้า ${n + 1}`}
              className={`wdot ${n === i ? 'wdot-on' : ''}`}
              onClick={() => go(n)}
            />
          ))}
        </div>
        <div className="welcome-btns">
          {i > 0 && (
            <button type="button" className="btn btn-quiet" onClick={() => go(i - 1)} aria-label="ย้อนกลับ">
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          )}
          {last ? (
            <button type="button" className="btn btn-main welcome-cta" onClick={finish}>
              เริ่มต้นใช้งาน
            </button>
          ) : (
            <button type="button" className="btn btn-main welcome-cta" onClick={() => go(i + 1)}>
              ถัดไป <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
