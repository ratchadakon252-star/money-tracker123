import type { CSSProperties, ReactNode } from 'react';
import { addMonths, monthLabel } from '../lib/dates';
import { formatBaht } from '../lib/money';

export function MonthSwitch({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="month-switch" data-tour="month-switch">
      <button type="button" className="icon-btn" onClick={() => onChange(addMonths(month, -1))} aria-label="เดือนก่อน">
        <Chevron dir="left" />
      </button>
      <h1 className="month-title">{monthLabel(month)}</h1>
      <button type="button" className="icon-btn" onClick={() => onChange(addMonths(month, 1))} aria-label="เดือนถัดไป">
        <Chevron dir="right" />
      </button>
    </div>
  );
}

export function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Baht({ value, className }: { value: number; className?: string }) {
  return (
    <span className={`num ${className ?? ''}`}>
      <span className="baht-sign">฿</span>
      {formatBaht(value)}
    </span>
  );
}

/** A plain bar. `ratio` above 1 is drawn full and marked over. */
export function Bar({ ratio, color, label }: { ratio: number; color?: string; label: string }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <div
      className={`bar ${ratio > 1 ? 'bar-over' : ''}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
    >
      <div className="bar-fill" style={{ width: `${pct}%`, '--bar': color } as CSSProperties} />
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children}
    </div>
  );
}
