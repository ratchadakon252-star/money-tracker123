import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ChartColumnBig, ChartPie, LayoutDashboard, Plus, Settings, Target, type LucideIcon } from 'lucide-react';
import { InsightsScreen } from './screens/InsightsScreen';
import { Onboarding } from './screens/Onboarding';
import { loadProfile } from './lib/profile';
import { Brand } from './ui/Brand';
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

export function App() {
  return (
    <ToastProvider>
      {firebaseReady ? <Gate /> : <Setup />}
      <UpdatePrompt />
    </ToastProvider>
  );
}

function Gate() {
  const auth = useAuth();
  // First visit on this device: two quick questions, then sign-in.
  const [asked, setAsked] = useState(() => loadProfile() !== null);
  if (auth.status === 'loading') return <div className="splash" aria-busy="true" />;
  if (auth.status === 'out') {
    if (!asked) return <Onboarding onDone={() => setAsked(true)} />;
    return <AuthScreen />;
  }
  // key: a different account starts from a clean state.
  return <Shell key={auth.user.uid} user={auth.user} />;
}

type Tab = 'month' | 'insights' | 'budget' | 'year' | 'settings';

const TABS: { id: Tab; label: string; Icon: LucideIcon }[] = [
  { id: 'month', label: 'ภาพรวม', Icon: LayoutDashboard },
  { id: 'insights', label: 'สถิติ', Icon: ChartPie },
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

  return (
    <div className="shell">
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
            onClick={() => setTab(t.id)}
          >
            <t.Icon size={21} strokeWidth={1.9} aria-hidden="true" />
            <span>{t.label}</span>
          </button>
        ))}
        <button type="button" className="add-btn" onClick={openAdd}>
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
          />
        )}
        {tab === 'insights' && <InsightsScreen month={month} onMonth={setMonth} items={data.items} />}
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
            คัดลอก <code>.env.example</code> เป็น <code>.env.local</code>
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
