import type { CSSProperties, ReactNode } from 'react';
import { Mascot, type MascotPose } from './Brand';

/*
 * Each welcome slide is one tidy picture card:
 * น้องฝน stands on the left, one small piece of the real app sits on the right.
 * Nothing overlaps, every card has the same size and the same frame.
 * Decoration only: the slide text carries the meaning (aria-hidden).
 */

export type SceneId = 'hello' | 'add' | 'charts' | 'budget' | 'devices' | 'ready';

function Panel({ tone, pose, children }: { tone: string; pose: MascotPose; children: ReactNode }) {
  return (
    <div className={`sn sn-${tone}`} aria-hidden="true">
      <div className="sn-fon">
        <Mascot pose={pose} size={150} />
      </div>
      <div className="sn-prop">{children}</div>
    </div>
  );
}

function Hello() {
  return (
    <div className="sn sn-cover" aria-hidden="true">
      <img src="/mascot/hero.jpg" alt="" width={300} height={300} />
    </div>
  );
}

function Add() {
  const rows = [
    { c: '#EA580C', n: 'อาหาร', v: '-45', k: 'exp' },
    { c: '#2563EB', n: 'เดินทาง', v: '-30', k: 'exp' },
    { c: '#1D4ED8', n: 'เงินเดือน', v: '+15,000', k: 'inc' },
  ];
  return (
    <Panel tone="blue" pose="wave">
      <div className="mock">
        <p className="mock-head">วันนี้</p>
        {rows.map((r, i) => (
          <div key={r.n} className="mock-row" style={{ animationDelay: `${0.15 + i * 0.25}s` }}>
            <i style={{ background: r.c }} />
            <span>{r.n}</span>
            <b className={r.k}>{r.v}</b>
          </div>
        ))}
        <span className="mock-fab">+</span>
      </div>
    </Panel>
  );
}

function Charts() {
  const r = 40;
  const c = 2 * Math.PI * r;
  const parts = [
    { v: 0.45, color: '#EA580C', n: 'อาหาร' },
    { v: 0.3, color: '#2563EB', n: 'เดินทาง' },
    { v: 0.25, color: '#DB2777', n: 'ซื้อของ' },
  ];
  let acc = 0;
  return (
    <Panel tone="violet" pose="thinking">
      <div className="mock mock-center">
        <svg viewBox="0 0 100 100" width={96} height={96}>
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
          {parts.map((p, i) => {
            const el = (
              <circle
                key={i}
                className="sn-seg"
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={p.color}
                strokeWidth="14"
                strokeDasharray={`${p.v * c - 1.5} ${c}`}
                strokeDashoffset={-acc * c}
                transform="rotate(-90 50 50)"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            );
            acc += p.v;
            return el;
          })}
        </svg>
        <ul className="mock-legend">
          {parts.map((p) => (
            <li key={p.n}>
              <i style={{ background: p.color }} />
              {p.n}
              <b>{Math.round(p.v * 100)}%</b>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function Budget() {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <Panel tone="green" pose="standing">
      <div className="mock mock-center">
        <div className="sn-ring">
          <svg viewBox="0 0 100 100" width={96} height={96}>
            <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="11" />
            <circle
              className="sn-ringfill"
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="#10B981"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * 0.28}
              transform="rotate(-90 50 50)"
              style={{ '--c': c } as CSSProperties}
            />
          </svg>
          <span>72%</span>
        </div>
        <p className="mock-note">ใช้ได้อีกวันละ</p>
        <p className="mock-big">฿350</p>
      </div>
    </Panel>
  );
}

function Devices() {
  return (
    <Panel tone="amber" pose="sitting">
      <div className="sn-devices">
        <div className="sn-laptop">
          <div className="sn-screen">
            <b>฿12,450</b>
            <div className="sn-bars">
              {[35, 60, 45, 80, 55].map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="sn-base" />
        </div>
        <div className="sn-phone">
          <b>฿12,450</b>
          <div className="sn-bars">
            {[35, 60, 45, 80, 55].map((h, i) => (
              <i key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Ready() {
  const bits = ['#F59E0B', '#3B82F6', '#10B981', '#EC4899', '#6366F1', '#F59E0B'];
  return (
    <div className="sn sn-blue sn-solo" aria-hidden="true">
      {bits.map((color, i) => (
        <span key={i} className="sn-confetti" style={{ background: color, left: `${12 + i * 15}%`, animationDelay: `${i * 0.18}s` }} />
      ))}
      <div className="sn-fon sn-fon-solo">
        <Mascot pose="jump" size={190} />
      </div>
    </div>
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
