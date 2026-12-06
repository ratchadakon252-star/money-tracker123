import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBaht } from '../lib/money';
import { useReducedMotion } from './hooks';

/*
 * Chart colours are fixed mid tones that read on both light and dark cards.
 * All values reach the charts in baht (satang / 100) so axes read naturally.
 */
export const C = {
  inc: '#10B981',
  exp: '#EF4444',
  accent: '#3B82F6',
  saved: '#6366F1',
  grid: '#94A3B833',
  axis: '#94A3B8',
};

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
export const axisBaht = (v: number) => compact.format(v);
export const toBaht = (satang: number) => satang / 100;

interface TipRow {
  name?: unknown;
  value?: unknown;
  color?: string;
}

function Tip({
  active,
  payload,
  title,
}: {
  active?: boolean;
  payload?: readonly TipRow[];
  title?: ReactNode;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="chart-tip">
      {title !== undefined && title !== '' && <p className="chart-tip-title">{title}</p>}
      {payload.map((p, i) => (
        <p key={i} className="chart-tip-row">
          <span className="key" style={{ background: p.color }} />
          <span>{String(p.name ?? '')}</span>
          <span className="num">฿{formatBaht(Math.round(Number(p.value ?? 0) * 100))}</span>
        </p>
      ))}
    </div>
  );
}

/** recharts passes its own props; we only read three of them. */
type AnyTipProps = { active?: boolean; payload?: unknown; label?: unknown };
const tip = (title: (label: unknown) => ReactNode) => (p: AnyTipProps) => (
  <Tip active={p.active} payload={p.payload as readonly TipRow[] | undefined} title={title(p.label)} />
);

const axisProps = {
  stroke: C.axis,
  tick: { fill: C.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

export interface Slice {
  id: string;
  name: string;
  value: number;
  fill: string;
}

/** Donut with the total in the middle. */
export function Donut({ data, center, label }: { data: Slice[]; center: ReactNode; label: string }) {
  const reduced = useReducedMotion();
  return (
    <div className="donut" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="64%"
            outerRadius="92%"
            paddingAngle={data.length > 1 ? 2 : 0}
            stroke="none"
            isAnimationActive={!reduced}
            animationDuration={500}
          />
          <Tooltip content={tip(() => '')} />
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center">{center}</div>
    </div>
  );
}

export interface DayRow {
  day: number;
  expense: number;
  income: number;
  balance: number;
}

/** Bars = spent each day, line = money left so far. */
export function DailyChart({ data, monthName }: { data: DayRow[]; monthName: string }) {
  const reduced = useReducedMotion();
  return (
    <div role="img" aria-label={`รายจ่ายรายวันและเงินคงเหลือ ${monthName}`}>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="day" {...axisProps} interval="preserveStartEnd" minTickGap={12} />
          <YAxis {...axisProps} tickFormatter={axisBaht} width={48} />
          <ReferenceLine y={0} stroke={C.axis} strokeOpacity={0.5} />
          <Tooltip cursor={{ fill: C.grid }} content={tip((l) => `วันที่ ${String(l)} ${monthName}`)} />
          <Bar dataKey="expense" name="จ่าย" fill={C.exp} radius={[3, 3, 0, 0]} maxBarSize={14} isAnimationActive={!reduced} />
          <Line
            dataKey="balance"
            name="เหลือสะสม"
            type="monotone"
            stroke={C.accent}
            strokeWidth={2}
            dot={false}
            isAnimationActive={!reduced}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface TrendRow {
  label: string;
  income: number;
  expense: number;
  net: number;
}

/** Income and expense bars per month with a net line. */
export function TrendChart({ data, height = 240 }: { data: TrendRow[]; height?: number }) {
  const reduced = useReducedMotion();
  return (
    <div role="img" aria-label="รายรับรายจ่ายรายเดือน">
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval={0} />
          <YAxis {...axisProps} tickFormatter={axisBaht} width={48} />
          <ReferenceLine y={0} stroke={C.axis} strokeOpacity={0.5} />
          <Tooltip cursor={{ fill: C.grid }} content={tip((l) => String(l))} />
          <Bar dataKey="income" name="รับ" fill={C.inc} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={!reduced} />
          <Bar dataKey="expense" name="จ่าย" fill={C.exp} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={!reduced} />
          <Line dataKey="net" name="เหลือ" type="monotone" stroke={C.accent} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={!reduced} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Running savings: how the money kept grows month after month. */
export function GrowthChart({ data }: { data: { label: string; saved: number }[] }) {
  const reduced = useReducedMotion();
  return (
    <div role="img" aria-label="เงินเก็บสะสม">
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="growFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.saved} stopOpacity={0.35} />
              <stop offset="100%" stopColor={C.saved} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
          <YAxis {...axisProps} tickFormatter={axisBaht} width={48} />
          <ReferenceLine y={0} stroke={C.axis} strokeOpacity={0.5} />
          <Tooltip content={tip((l) => String(l))} />
          <Area
            dataKey="saved"
            name="เก็บสะสม"
            type="monotone"
            stroke={C.saved}
            strokeWidth={2}
            fill="url(#growFill)"
            isAnimationActive={!reduced}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeekdayChart({ data }: { data: { label: string; avg: number }[] }) {
  const reduced = useReducedMotion();
  return (
    <div role="img" aria-label="จ่ายเฉลี่ยแต่ละวันในสัปดาห์">
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval={0} />
          <YAxis {...axisProps} tickFormatter={axisBaht} width={48} />
          <Tooltip cursor={{ fill: C.grid }} content={tip((l) => `วัน${String(l)}`)} />
          <Bar dataKey="avg" name="เฉลี่ยต่อวัน" fill={C.accent} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={!reduced} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Progress ring. Over 100% turns red and stays full. */
export function Ring({
  ratio,
  color,
  size = 64,
  stroke = 7,
  children,
  label,
}: {
  ratio: number;
  color: string;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(1, ratio));
  const tone = ratio > 1 ? C.exp : color;
  return (
    <span className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.grid} strokeWidth={stroke} />
        <circle
          className="ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - shown)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-center">{children}</span>
    </span>
  );
}

export function Delta({ ratio, goodWhenUp }: { ratio: number | null; goodWhenUp: boolean }) {
  if (ratio === null) return <span className="delta muted">ไม่มีเดือนก่อนให้เทียบ</span>;
  const up = ratio > 0;
  const flat = Math.abs(ratio) < 0.005;
  const good = flat ? null : up === goodWhenUp;
  return (
    <span className={`delta ${good === null ? 'muted' : good ? 'delta-good' : 'delta-bad'}`}>
      {flat ? 'เท่าเดือนก่อน' : `${up ? '▲' : '▼'} ${Math.abs(Math.round(ratio * 100))}% จากเดือนก่อน`}
    </span>
  );
}
