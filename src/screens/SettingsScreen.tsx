import { useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { Transaction } from '../types';
import { authMessage, codeOf, confirmIdentity, deleteAccount, signOut, usesPassword } from '../lib/auth';
import { importCsv, toCsv, type ImportResult } from '../lib/csv';
import { monthLabel, todayKey } from '../lib/dates';
import { allTx, importRows, wipeUser } from '../lib/repo';
import { monthSummaryText } from '../lib/share';
import { applyTheme, loadTheme, type Theme } from '../lib/theme';
import { answerLabel, GOALS, loadProfile, OCCUPATIONS, type Profile } from '../lib/profile';
import { Onboarding } from './Onboarding';
import { byCategory, inMonth, totals } from '../lib/summary';
import { useOnline } from '../ui/hooks';
import { useToast } from '../ui/Toast';

export function SettingsScreen({ user, month, items }: { user: User; month: string; items: Transaction[] }) {
  const toast = useToast();
  const online = useOnline();
  const monthTx = useMemo(() => inMonth(items, month), [items, month]);
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [redo, setRedo] = useState(false);

  const share = async () => {
    const text = monthSummaryText(month, totals(monthTx), byCategory(monthTx, 'expense'));
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast.show('คัดลอกสรุปแล้ว เอาไปวางในแชตได้เลย');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      toast.show('แชร์ไม่สำเร็จ', { tone: 'error' });
    }
  };

  const exportAll = async () => {
    try {
      const all = await allTx(user.uid);
      if (all.length === 0) return toast.show('ยังไม่มีรายการให้ส่งออก');
      const blob = new Blob([toCsv(all)], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `money-${todayKey()}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.show('ส่งออกไม่สำเร็จ', { tone: 'error' });
    }
  };

  if (redo) {
    return (
      <Onboarding
        initial={profile}
        onDone={(p) => {
          setProfile(p);
          setRedo(false);
          toast.show('บันทึกคำตอบแล้ว');
        }}
      />
    );
  }

  return (
    <div className="screen settings">
      <h1 className="screen-title">ตั้งค่า</h1>

      <section className="group">
        <div className="account">
          <span className="avatar" aria-hidden="true">
            {(user.displayName || user.email || '?').charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="strong">{user.displayName || 'ไม่มีชื่อ'}</p>
            <p className="muted small">{user.email}</p>
          </div>
        </div>
      </section>

      <section className="group">
        <h2 className="section-title">เกี่ยวกับคุณ</h2>
        <div className="item item-block">
          <p className="cat-line">
            <span className="muted">อาชีพ</span>
            <span>{profile ? answerLabel(profile.occupation, OCCUPATIONS) : 'ไม่ระบุ'}</span>
          </p>
          <p className="cat-line">
            <span className="muted">เป้าหมาย</span>
            <span>{profile ? answerLabel(profile.goal, GOALS) : 'ไม่ระบุ'}</span>
          </p>
          <p className="muted small">เก็บไว้ในเครื่องนี้เท่านั้น ไม่ส่งไปไหน</p>
        </div>
        <button type="button" className="item" onClick={() => setRedo(true)}>
          ตอบคำถามใหม่
        </button>
      </section>

      <section className="group">
        <h2 className="section-title">หน้าตา</h2>
        <div className="item item-block">
          <span>ธีม</span>
          <div className="segmented three" role="radiogroup" aria-label="ธีม">
            {(
              [
                ['auto', 'ตามเครื่อง'],
                ['light', 'สว่าง'],
                ['dark', 'มืด'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={theme === id}
                className={`seg ${theme === id ? 'seg-on' : ''}`}
                onClick={() => {
                  setTheme(id);
                  applyTheme(id);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="group">
        <h2 className="section-title">แชร์และสำรอง</h2>
        <button type="button" className="item" onClick={share} disabled={monthTx.length === 0}>
          แชร์สรุป{monthLabel(month)}
        </button>
        <button type="button" className="item" onClick={exportAll}>
          ส่งออกทุกรายการเป็น CSV
          <span className="muted small">เปิดใน Excel หรือ Google Sheets ได้</span>
        </button>
        <ImportBox uid={user.uid} />
      </section>

      <section className="group">
        <h2 className="section-title">บัญชี</h2>
        <button
          type="button"
          className="item"
          onClick={() => signOut().catch(() => toast.show('ออกจากระบบไม่สำเร็จ', { tone: 'error' }))}
        >
          ออกจากระบบ
        </button>
        <DeleteBox user={user} online={online} />
      </section>

      <p className="muted small pad">
        ใช้ตอนไม่มีเน็ตได้ รายการจะส่งขึ้นเองเมื่อต่อเน็ต · ติดตั้งลงเครื่องได้จากเมนูเบราว์เซอร์ "เพิ่มไปยังหน้าจอหลัก"
      </p>
    </div>
  );
}

function ImportBox({ uid }: { uid: string }) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [name, setName] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.show('ไฟล์ใหญ่เกิน 5 MB', { tone: 'error' });
    setName(file.name);
    setResult(importCsv(await file.text()));
  };

  const run = () => {
    if (!result || result.rows.length === 0) return;
    const n = result.rows.length;
    importRows(uid, result.rows).catch(() => toast.show('นำเข้าไม่ครบ ลองใหม่อีกครั้ง', { tone: 'error' }));
    toast.show(`นำเข้า ${n.toLocaleString('th-TH')} รายการแล้ว`);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="item item-block">
      <label className="file-label">
        นำเข้าจาก CSV
        <span className="muted small">ต้องมีคอลัมน์ date, type, category, amount, note · นำเข้าไฟล์เดิมซ้ำ รายการไม่เบิ้ล</span>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={(e) => void pick(e.target.files?.[0])} />
      </label>

      {result && (
        <div className="import-preview" role="status">
          <p>
            {name}: พร้อมนำเข้า <strong>{result.rows.length.toLocaleString('th-TH')}</strong> รายการ
            {result.errors.length > 0 && `, ข้าม ${result.errors.length} แถว`}
          </p>
          {result.errors.length > 0 && (
            <ul className="small muted">
              {result.errors.slice(0, 5).map((er) => (
                <li key={er.line}>
                  แถว {er.line}: {er.reason}
                </li>
              ))}
              {result.errors.length > 5 && <li>และอีก {result.errors.length - 5} แถว</li>}
            </ul>
          )}
          <div className="form-actions">
            <button type="button" className="btn btn-quiet" onClick={() => setResult(null)}>
              ยกเลิก
            </button>
            <button type="button" className="btn btn-main" onClick={run} disabled={result.rows.length === 0}>
              นำเข้า
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DeleteBox({ user, online }: { user: User; online: boolean }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const needPw = usesPassword(user);

  if (!open) {
    return (
      <button type="button" className="item danger" onClick={() => setOpen(true)}>
        ลบบัญชีและข้อมูลทั้งหมด
      </button>
    );
  }

  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      // Order matters: prove identity, then delete data while still allowed, then the account.
      await confirmIdentity(user, password);
      await wipeUser(user.uid);
      await deleteAccount(user);
      toast.show('ลบบัญชีแล้ว');
    } catch (e) {
      setErr(e instanceof Error && e.message === 'missing-password' ? 'ใส่รหัสผ่านก่อน' : authMessage(e));
      if (codeOf(e) === 'auth/requires-recent-login') await signOut().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="item item-block danger-box">
      <p className="strong">ลบแล้วกู้คืนไม่ได้</p>
      <p className="small">ส่งออก CSV เก็บไว้ก่อน ถ้ายังอยากได้ข้อมูล</p>
      <label className="field">
        <span>พิมพ์คำว่า ลบ</span>
        <input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
      </label>
      {needPw && (
        <label className="field">
          <span>รหัสผ่าน</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
      )}
      {!online && <p className="form-error">ต้องต่อเน็ตก่อน</p>}
      {err && (
        <p className="form-error" role="alert">
          {err}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)} disabled={busy}>
          ยกเลิก
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={go}
          disabled={busy || !online || word.trim() !== 'ลบ' || (needPw && !password)}
        >
          {busy ? 'กำลังลบ…' : 'ลบถาวร'}
        </button>
      </div>
    </div>
  );
}
