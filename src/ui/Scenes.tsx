import type { CSSProperties, ReactNode } from 'react';
import { Mascot, type MascotPose } from './Brand';

/*
 * Little stages where น้องฝน does something with the app's own parts.
 * Poses come from the six drawings; each scene turns, tilts, flips and moves
 * her so she leans into what she is doing. Everything is decoration: the slide
 * text carries the meaning, so the whole scene is aria-hidden.
 */

export type SceneId = 'hello' | 'add' | 'charts' | 'budget' | 'devices' | 'ready';

function Fon({
  pose,
  size,
  style,
  className,
}: {
  pose: MascotPose;
  size: number;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <span className={`fon ${className ?? ''}`} style={{ width: size, ...style }}>
      <Mascot pose={pose} size={size} />
    </span>
  );
}

function Coin({ style, className }: { style?: CSSProperties; className?: string }) {
  return (
    <span className={`coin ${className ?? ''}`} style={style}>
      ฿
    </span>
  );
}

function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`stage ${className ?? ''}`} aria-hidden="true">
      {children}
    </div>
  );
}

/** Waves hello from the cover art while coins float up around her. */
function Hello() {
  return (
    <Stage className="stage-hello">
      <img src="/mascot/hero.jpg" alt="" className="sc-hero" width={220} height={220} />
      <Coin className="float" style={{ left: 18, top: 40, animationDelay: '0s' }} />
      <Coin className="float" style={{ right: 14, top: 70, animationDelay: '.8s' }} />
      <Coin className="float sm" style={{ left: 40, bottom: 34, animationDelay: '1.5s' }} />
      <span className="spark" style={{ right: 40, top: 22 }} />
      <span className="spark" style={{ left: 64, top: 12, animationDelay: '.6s' }} />
    </Stage>
  );
}

/** Leans over a phone and taps "+", the new entry slides into the list. */
function Add() {
  return (
    <Stage className="stage-add">
      <div className="sc-phone">
        <div className="sc-phone-bar">วันนี้</div>
        <div className="sc-row in1">
          <i style={{ background: '#EA580C' }} />
          <span>อาหาร</span>
          <b className="exp">-45</b>
        </div>
        <div className="sc-row in2">
          <i style={{ background: '#2563EB' }} />
          <span>เดินทาง</span>
          <b className="exp">-30</b>
        </div>
        <div className="sc-row in3 sc-row-new">
          <i style={{ background: '#1D4ED8' }} />
          <span>เงินเดือน</span>
          <b className="inc">+15,000</b>
        </div>
        <span className="sc-fab">+</span>
        <span className="sc-tap" />
      </div>
      {/* Mirrored so she faces the phone, tilted forward as if reaching for the button. */}
      <Fon pose="wave" size={150} className="lean" style={{ left: -6, bottom: -4, transform: 'scaleX(-1) rotate(-6deg)' }} />
    </Stage>
  );
}

/** Puzzles over where the money went while the donut draws itself. */
function Charts() {
  const r = 46;
  const c = 2 * Math.PI * r;
  const parts = [
    { v: 0.42, color: '#EA580C' },
    { v: 0.26, color: '#2563EB' },
    { v: 0.18, color: '#DB2777' },
    { v: 0.14, color: '#7C3AED' },
  ];
  let acc = 0;
  return (
    <Stage className="stage-charts">
      <svg className="sc-donut" viewBox="0 0 120 120" width={150} height={150}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="16" />
        {parts.map((p, i) => {
          const seg = (
            <circle
              key={i}
              className="sc-seg"
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={p.color}
              strokeWidth="16"
              strokeDasharray={`${p.v * c - 2} ${c}`}
              strokeDashoffset={-acc * c}
              transform="rotate(-90 60 60)"
              style={{ animationDelay: `${i * 0.25}s` }}
            />
          );
          acc += p.v;
          return seg;
        })}
      </svg>
      <div className="sc-bars">
        {[40, 70, 52, 88].map((h, i) => (
          <span key={i} style={{ height: `${h}%`, animationDelay: `${0.6 + i * 0.15}s` }} />
        ))}
      </div>
      <span className="sc-think">เงินไปไหนนะ?</span>
      <Fon pose="thinking" size={140} className="sway" style={{ right: -8, bottom: -6, transform: 'rotate(4deg)' }} />
    </Stage>
  );
}

/** Drops a coin into the budget ring and checks how much is left. */
function Budget() {
  const r = 50;
  const c = 2 * Math.PI * r;
  return (
    <Stage className="stage-budget">
      <div className="sc-ringbox">
        <svg viewBox="0 0 120 120" width={150} height={150}>
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="12" />
          <circle
            className="sc-ringfill"
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#3B82F6"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * 0.28}
            transform="rotate(-90 60 60)"
            style={{ '--c': c } as CSSProperties}
          />
        </svg>
        <span className="sc-ringpct">72%</span>
      </div>
      <span className="sc-chip">ใช้ได้อีกวันละ ฿350</span>
      <Coin className="drop" style={{ left: 150, top: 0 }} />
      <Fon pose="standing" size={140} className="hop" style={{ left: -10, bottom: -6, transform: 'rotate(-3deg)' }} />
    </Stage>
  );
}

/** Sits on the laptop, the phone beside her shows the same numbers. */
function Devices() {
  return (
    <Stage className="stage-devices">
      <div className="sc-laptop">
        <div className="sc-screen">
          <span className="sc-mini-hero">฿12,450</span>
          <div className="sc-mini-bars">
            {[30, 55, 40, 70, 50].map((h, i) => (
              <i key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="sc-base" />
      </div>
      <div className="sc-phone sc-phone-sm">
        <span className="sc-mini-hero">฿12,450</span>
        <div className="sc-mini-bars">
          {[30, 55, 40, 70, 50].map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
      <span className="sc-sync">⟳</span>
      {/* Sitting pose perched on the laptop lid. */}
      <Fon pose="sitting" size={118} style={{ left: 54, top: -38 }} />
    </Stage>
  );
}

/** Jumps for joy in a burst of coins and confetti. */
function Ready() {
  const bits = [
    { x: -90, y: -70, c: '#F59E0B' },
    { x: 80, y: -80, c: '#3B82F6' },
    { x: -110, y: 10, c: '#10B981' },
    { x: 105, y: 0, c: '#EC4899' },
    { x: -60, y: -110, c: '#6366F1' },
    { x: 50, y: -115, c: '#F59E0B' },
  ];
  return (
    <Stage className="stage-ready">
      {bits.map((b, i) => (
        <span
          key={i}
          className="confetti"
          style={{ background: b.c, '--x': `${b.x}px`, '--y': `${b.y}px`, animationDelay: `${i * 0.08}s` } as CSSProperties}
        />
      ))}
      <Coin className="burst" style={{ '--x': '-70px', '--y': '-40px' } as CSSProperties} />
      <Coin className="burst sm" style={{ '--x': '75px', '--y': '-50px', animationDelay: '.15s' } as CSSProperties} />
      <Fon pose="jump" size={200} className="jumping" style={{ left: '50%', bottom: 0, marginLeft: -100 }} />
    </Stage>
  );
}

export function Scene({ id }: { id: SceneId }) {
  switch (id) {
    case 'hello':
      return <Hello />;
    case 'add':
      return <Add />;
    case 'charts':
      return <Charts />;
    case 'budget':
      return <Budget />;
    case 'devices':
      return <Devices />;
    case 'ready':
      return <Ready />;
  }
}
