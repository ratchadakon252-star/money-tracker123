import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { inFrame, inNativeShell } from './lib/auth';
import { isStandalone } from './lib/install';
import { InstallGate } from './screens/InstallGate';
import { ErrorBoundary } from './ui/ErrorBoundary';
import {
  ChartColumnBig,
  ChartPie,
  CircleHelp,
  LayoutDashboard,
  Plus,
  Settings,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { Welcome, welcomeSeen } from './screens/Welcome';
import { Tour, tourDone } from './ui/Tour';
import { InsightsScreen } from './screens/InsightsScreen';
import { Onboarding } from './screens/Onboarding';
import { loadProfile } from './lib/profile';
import { Brand, Mascot } from './ui/Brand';
import type { Transaction } from './types';
import { firebaseReady } from './lib/firebase';
import { monthOf, todayKey, yearOf } from './lib/dates';
import { AuthScreen } from './screens/AuthScreen';
import { BudgetScreen } from './screens/BudgetScreen';
import { MonthScreen } from './screens/MonthScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { YearScreen } from './screens/YearScreen';
import { useAuth, useBudgets, useOnline, useYear } from './ui/hooks';
import { Sheet } from './ui/Sheet';
import { ToastProvider } from './ui/Toast';
import { TxForm } from './ui/TxForm';
import { UpdatePrompt } from './ui/UpdatePrompt';

/**
 * In a normal browser tab the app is not usable: only the install page shows.
 * Exceptions: the installed app itself, the Android/Windows shells, a dev server,
 * and AI Studio's preview frame (so the app can still be edited there).
 */
function mustInstall(): boolean {
  if (import.meta.env.DEV) return false;
  return !isStandalone() && !inNativeShell() && !inFrame();
}

export function App() {
  const [gate] = useState(mustInstall);
  return (
    <ErrorBoundary>
      <ToastProvider>
        {gate ? <InstallGate /> : firebaseReady ? <Gate /> : <Setup />}
        {!gate && <UpdatePrompt />}
      </ToastProvider>
    </ErrorBoundary>
  );
}

/** Loading screen that never leaves you stuck: after 10 s it offers a reload. */
function Splash() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSlow(true), 10000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <main className="splash" aria-busy="true">
      <Mascot pose="standing" size={120} />
      {slow ? (
        <div className="splash-slow">
          <p className="muted">โหลดนานกว่าปกติ เช็กเน็ตแล้วลองใหม่</p>
          <button type="button" className="btn btn-main" onClick={() => window.location.reload()}>
            โหลดใหม่
          </button>
        </div>
      ) : (
        <span className="spinner" aria-label="กำลังโหลด" />
      )}
    </main>
  );
}

function Gate() {
  const auth = useAuth();
  // First visit on this device: welcome slides -> two questions -> sign-in.
  const [welcomed, setWelcomed] = useState(welcomeSeen);
  const [asked, setAsked] = useState(() => loadProfile() !== null);
  if (auth.status === 'loading') return <Splash />;
  if (auth.status === 'out') {
    if (!welcomed) return <Welcome onDone={() => setWelcomed(true)} />;
    // Old answers are picked already, so replaying is quick; they can be changed.
    if (!asked) return <Onboarding initial={loadProfile()} onDone={() => setAsked(true)} />;
    // Replaying the intro runs the whole start again: slides, then the questions.
    return (
      <AuthScreen
        onIntro={() => {
          setWelcomed(false);
          setAsked(false);
        }}
      />
    );
  }
  // key: a different account starts from a clean state.
  return <Shell key={auth.user.uid} user={auth.user} />;
}

type Tab = 'month' | 'insights' | 'budget' | 'year' | 'settings';

const TABS: { id: Tab; label: string; Icon: LucideIcon }[] = [
  { id: 'month', label: 'ภาพรวม', Icon: LayoutDashboard },
  { id: 'insights', label: 'สรุป', Icon: ChartPie },
  { id: 'budget', label: 'งบ', Icon: Target },
  { id: 'year', label: 'ทั้งปี', Icon: ChartColumnBig },
  { id: 'settings', label: 'ตั้งค่า', Icon: Settings },
];

function Shell({ user }: { user: User }) {
  const [tab, setTab] = useState<Tab>('month');
  const [month, setMonth] = useState(() => monthOf(todayKey()));
  const [sheet, setSheet] = useState<{ editing: Transaction | null } | null>(null);
  const online = useOnline();

  const year = yearOf(month);
  const data = useYear(user.uid, year);
  const limits = useBudgets(user.uid);

  const today = todayKey();
  const defaultDate = monthOf(today) === month ? today : `${month}-01`;

  const openAdd = () => setSheet({ editing: null });

  // The how-to tour runs once after the first sign-in on this device; "?" replays it.
  const [touring, setTouring] = useState(() => !tourDone());
  const startTour = () => {
    setSheet(null);
    setTab('month');
    setTouring(true);
  };

  return (
    <div className="shell">
      <button type="button" className="help-btn" onClick={startTour} aria-label="สอนใช้งาน" data-tour="help">
        <CircleHelp size={20} aria-hidden="true" />
      </button>
      {touring && <Tour onClose={() => setTouring(false)} />}
      <nav className="nav" aria-label="เมนู">
        <div className="brand">
          <Brand />
        </div>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-btn ${tab === t.id ? 'nav-on' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            data-tour={`nav-${t.id}`}
            onClick={() => setTab(t.id)}
          >
            <t.Icon size={21} strokeWidth={1.9} aria-hidden="true" />
            <span>{t.label}</span>
          </button>
        ))}
        <button type="button" className="add-btn" onClick={openAdd} data-tour="add">
          <Plus size={22} strokeWidth={2.4} aria-hidden="true" />
          <span className="add-label">จดรายการ</span>
        </button>
      </nav>

      <main className="main">
        {(!online || data.pending > 0) && (
          <p className="sync-note" role="status">
            {!online ? 'ออฟไลน์อยู่ จดต่อได้ จะส่งขึ้นเมื่อมีเน็ต' : `กำลังส่ง ${data.pending} รายการ…`}
          </p>
        )}
        {data.error && (
          <p className="notice notice-error" role="alert">
            โหลดข้อมูลไม่ได้ ลองรีเฟรชหน้า
          </p>
        )}

        {tab === 'month' && (
          <MonthScreen
            month={month}
            onMonth={setMonth}
            items={data.items}
            loading={data.loading}
            limits={limits}
            onAdd={openAdd}
            onEdit={(tx) => setSheet({ editing: tx })}
            onBudgets={() => setTab('budget')}
            onTips={() => setTab('insights')}
          />
        )}
        {tab === 'insights' && <InsightsScreen month={month} onMonth={setMonth} items={data.items} limits={limits} />}
        {tab === 'budget' && (
          <BudgetScreen uid={user.uid} month={month} onMonth={setMonth} items={data.items} limits={limits} />
        )}
        {tab === 'year' && (
          <YearScreen
            year={year}
            onYear={(y) => setMonth(`${y}-${month.slice(5, 7)}`)}
            items={data.items}
            onPickMonth={(m) => {
              setMonth(m);
              setTab('month');
            }}
          />
        )}
        {tab === 'settings' && <SettingsScreen user={user} month={month} items={data.items} />}
      </main>

      <Sheet open={sheet !== null} title={sheet?.editing ? 'แก้รายการ' : 'จดรายการ'} onClose={() => setSheet(null)}>
        {sheet && (
          <TxForm
            key={sheet.editing?.id ?? 'new'}
            uid={user.uid}
            editing={sheet.editing}
            defaultDate={defaultDate}
            onDone={() => setSheet(null)}
          />
        )}
      </Sheet>
    </div>
  );
}

function Setup() {
  return (
    <main className="auth">
      <div className="auth-card setup">
        <h1>ยังไม่ได้เชื่อม Firebase</h1>
        <p className="strong">ใน AI Studio</p>
        <p>
          พิมพ์บอก AI ว่า "เชื่อม Firebase ให้แอปนี้ ห้ามแก้โค้ดอื่น" แล้วรอให้มีไฟล์{' '}
          <code>firebase-applet-config.json</code>
        </p>
        <p className="strong">บนคอม</p>
        <ol>
          <li>
            คัดลอก <code>.env.local.example</code> เป็น <code>.env.local</code>
          </li>
          <li>ใส่ค่าจาก Firebase console</li>
          <li>
            รัน <code>npm run dev</code> ใหม่
          </li>
        </ol>
        <p className="muted small">ดูขั้นตอนเต็มใน README.md</p>
      </div>
    </main>
  );
}
