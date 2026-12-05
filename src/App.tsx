import { useState } from 'react';
import type { User } from 'firebase/auth';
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
  if (auth.status === 'loading') return <div className="splash" aria-busy="true" />;
  if (auth.status === 'out') return <AuthScreen />;
  // key: a different account starts from a clean state.
  return <Shell key={auth.user.uid} user={auth.user} />;
}

type Tab = 'month' | 'budget' | 'year' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'month', label: 'รายการ', icon: 'M4 6h16M4 12h16M4 18h10' },
  { id: 'budget', label: 'งบ', icon: 'M12 3a9 9 0 109 9h-9z M14 3.5A8 8 0 0120.5 10H14z' },
  { id: 'year', label: 'ทั้งปี', icon: 'M5 20V10M10 20V4M15 20v-8M20 20v-5' },
  { id: 'settings', label: 'ตั้งค่า', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6z M4 12h2M18 12h2M12 4v2M12 18v2' },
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
          <img src="/icon.svg" alt="" width="28" height="28" />
          <span>จดตังค์</span>
        </div>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-btn ${tab === t.id ? 'nav-on' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d={t.icon} stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{t.label}</span>
          </button>
        ))}
        <button type="button" className="add-btn" onClick={openAdd}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <span className="add-label">จด</span>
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
          />
        )}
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
