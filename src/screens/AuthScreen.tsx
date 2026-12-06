import { useState, type FormEvent } from 'react';
import { authMessage, inNativeShell, resetPassword, signInEmail, signInGoogle, signUpEmail } from '../lib/auth';

const native = inNativeShell();
import { ChartPie, PencilLine, Smartphone } from 'lucide-react';
import { Brand, Mascot } from '../ui/Brand';

type Mode = 'in' | 'up' | 'reset';

export function AuthScreen({ onIntro }: { onIntro?: () => void }) {
  const [mode, setMode] = useState<Mode>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  const run = async (fn: () => Promise<void>, ok?: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      if (ok) setMsg({ text: ok, error: false });
    } catch (e) {
      setMsg({ text: authMessage(e), error: true });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'reset') {
      void run(() => resetPassword(email), 'ส่งลิงก์ตั้งรหัสใหม่ไปที่อีเมลแล้ว');
    } else if (mode === 'up') {
      if (password.length < 8) return setMsg({ text: 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัว', error: true });
      void run(() => signUpEmail(name, email, password));
    } else {
      void run(() => signInEmail(email, password));
    }
  };

  const switchTo = (m: Mode) => {
    setMode(m);
    setMsg(null);
  };

  return (
    <main className="login">
      <aside className="login-art" aria-hidden="true">
        <img src="/mascot/hero.jpg" alt="" width={320} height={320} className="login-hero" />
        <p className="login-art-title">จดง่าย เห็นชัด เก็บเงินได้จริง</p>
        <ul className="login-art-list">
          <li>
            <PencilLine size={16} /> จดรายการในไม่กี่วินาที
          </li>
          <li>
            <ChartPie size={16} /> กราฟบอกว่าเงินไปไหน
          </li>
          <li>
            <Smartphone size={16} /> มือถือกับคอมข้อมูลตรงกัน
          </li>
        </ul>
      </aside>

      <div className="login-panel">
      <div className="auth-card login-card">
        <div className="login-head">
          <Brand size="lg" />
          <Mascot pose={mode === 'up' ? 'jump' : 'wave'} size={88} className="login-mascot" />
        </div>

        {mode !== 'reset' ? (
          <div className="segmented" role="tablist" aria-label="เข้าระบบหรือสมัคร">
            {(
              [
                ['in', 'เข้าระบบ'],
                ['up', 'สมัครใหม่'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                className={`seg ${mode === m ? 'seg-on' : ''}`}
                onClick={() => switchTo(m)}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div>
            <h1 className="q-title">ตั้งรหัสผ่านใหม่</h1>
            <p className="muted small">ใส่อีเมลที่ใช้สมัคร เราจะส่งลิงก์ไปให้</p>
          </div>
        )}

        {mode !== 'reset' && native && (
          <p className="muted small">ในแอปที่ติดตั้ง ใช้อีเมลกับรหัสผ่านเข้าระบบ</p>
        )}

        {mode !== 'reset' && !native && (
          <>
            <button type="button" className="btn btn-google" onClick={() => void run(signInGoogle)} disabled={busy}>
              <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
                <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.2z" />
                <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.6-3.9-12.3-9.1H4.4v5.7C8 41.1 15.4 46 24 46z" />
                <path fill="#FBBC05" d="M11.7 28.2c-.4-1.3-.7-2.7-.7-4.2s.3-2.9.7-4.2v-5.7H4.4C2.9 17.1 2 20.4 2 24s.9 6.9 2.4 9.9l7.3-5.7z" />
                <path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.4 2 8 6.9 4.4 14.1l7.3 5.7c1.7-5.2 6.6-9.1 12.3-9.1z" />
              </svg>
              เข้าด้วย Google
            </button>
            <div className="or">
              <span>หรือใช้อีเมล</span>
            </div>
          </>
        )}

        <form onSubmit={submit} className="auth-form" noValidate>
          {mode === 'up' && (
            <label className="field">
              <span>ชื่อ</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
          )}
          <label className="field">
            <span>อีเมล</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>
          {mode !== 'reset' && (
            <label className="field">
              <span>รหัสผ่าน</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
                minLength={mode === 'up' ? 8 : undefined}
                required
              />
            </label>
          )}

          {msg && (
            <p className={msg.error ? 'form-error' : 'form-ok'} role={msg.error ? 'alert' : 'status'}>
              {msg.text}
            </p>
          )}

          <button type="submit" className="btn btn-main wide" disabled={busy || !email.trim()}>
            {busy ? 'รอสักครู่…' : mode === 'in' ? 'เข้าระบบ' : mode === 'up' ? 'สมัคร' : 'ส่งลิงก์ตั้งรหัสใหม่'}
          </button>
        </form>

        <div className="auth-links">
          {mode === 'in' && (
            <button type="button" className="link" onClick={() => switchTo('reset')}>
              ลืมรหัสผ่าน?
            </button>
          )}
          {mode === 'reset' && (
            <button type="button" className="link" onClick={() => switchTo('in')}>
              กลับไปหน้าเข้าระบบ
            </button>
          )}
        </div>

        {onIntro && (
          <button type="button" className="link login-intro" onClick={onIntro}>
            ดูแนะนำแอปอีกครั้ง
          </button>
        )}
        <p className="muted small login-note">ข้อมูลของคุณเห็นได้แค่บัญชีคุณเท่านั้น</p>
      </div>
      </div>
    </main>
  );
}
