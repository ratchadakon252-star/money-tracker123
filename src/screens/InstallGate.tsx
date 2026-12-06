import { useEffect, useState, type ReactNode } from 'react';
import { Download, EllipsisVertical, MonitorDown, Share, SquarePlus } from 'lucide-react';
import { browser, canPrompt, device, justInstalled, onInstallChange, promptInstall } from '../lib/install';
import { Brand, Mascot } from '../ui/Brand';

/**
 * Shown instead of the app whenever it is opened in a browser tab.
 * There is no "use on the web" way out: closing the install window only brings this page back.
 */
export function InstallGate() {
  const dev = device();
  const br = browser();
  const [offer, setOffer] = useState(canPrompt);
  const [done, setDone] = useState(justInstalled);
  const [said, setSaid] = useState<'dismissed' | null>(null);

  useEffect(
    () =>
      onInstallChange(() => {
        setOffer(canPrompt());
        setDone(justInstalled());
      }),
    [],
  );

  const install = async () => {
    const r = await promptInstall();
    if (r === 'accepted') setDone(true);
    else setSaid('dismissed');
  };

  const inApp = br === 'line' || br === 'facebook' || br === 'instagram' || br === 'other-inapp';

  return (
    <main className="gate">
      <div className="gate-card">
        <Brand size="lg" />
        <Mascot pose={done ? 'sparkle' : said ? 'thinking' : 'wave'} size={150} className="gate-mascot" />

        {done ? (
          <>
            <h1 className="q-title">ติดตั้งแล้ว</h1>
            <p className="muted">ปิดหน้านี้ได้เลย แล้วเปิด จดตังค์ จากหน้าจอหลัก หรือรายการแอป</p>
          </>
        ) : (
          <>
            <h1 className="q-title">ติดตั้งแอปก่อนใช้งาน</h1>
            <p className="muted">
              จดตังค์ใช้ได้เฉพาะแบบติดตั้ง ไม่ต้องโหลดจากร้านแอป ฟรี ใช้ที่เครื่องน้อย และใช้ตอนไม่มีเน็ตได้
            </p>

            {said && <p className="gate-warn">ยังไม่ได้ติดตั้ง ต้องติดตั้งก่อนจึงใช้งานได้</p>}

            {inApp ? (
              <Steps
                title="เปิดในเบราว์เซอร์ก่อน"
                steps={
                  dev === 'ios'
                    ? ['กดปุ่ม ••• หรือ แชร์ ที่มุมจอ', 'เลือก เปิดใน Safari', 'ทำตามขั้นติดตั้งในหน้านั้น']
                    : ['กดปุ่ม ⋮ หรือ ••• ที่มุมจอ', 'เลือก เปิดในเบราว์เซอร์ หรือ เปิดใน Chrome', 'ทำตามขั้นติดตั้งในหน้านั้น']
                }
              />
            ) : offer ? (
              <button type="button" className="btn btn-main gate-btn" onClick={() => void install()}>
                <Download size={20} aria-hidden="true" /> ติดตั้งแอป
              </button>
            ) : dev === 'ios' ? (
              br === 'safari' || br === 'chrome' || br === 'edge' ? (
                <Steps
                  title="ติดตั้งบน iPhone / iPad"
                  steps={[
                    <>
                      กดปุ่ม แชร์ <Share size={16} aria-label="แชร์" /> {br === 'safari' ? 'ด้านล่างจอ' : 'ข้างช่อง URL'}
                    </>,
                    <>
                      เลื่อนลง แล้วกด เพิ่มไปยังหน้าจอโฮม <SquarePlus size={16} aria-hidden="true" />
                    </>,
                    'กด เพิ่ม ที่มุมขวาบน',
                    'เปิด จดตังค์ จากหน้าจอโฮม',
                  ]}
                />
              ) : (
                <Steps title="เปิดใน Safari ก่อน" steps={['คัดลอกลิงก์นี้', 'เปิดแอป Safari แล้ววางลิงก์', 'กด แชร์ แล้ว เพิ่มไปยังหน้าจอโฮม']} />
              )
            ) : dev === 'android' ? (
              <Steps
                title="ติดตั้งบน Android"
                steps={[
                  <>
                    กดปุ่ม <EllipsisVertical size={16} aria-label="เมนู" /> ที่มุมขวาบน
                  </>,
                  'กด ติดตั้งแอป หรือ เพิ่มลงในหน้าจอหลัก',
                  'กด ติดตั้ง',
                  'เปิด จดตังค์ จากหน้าจอหลัก',
                ]}
                note={br === 'firefox' || br === 'other' ? 'ถ้าไม่เจอเมนูนี้ ให้เปิดลิงก์ใน Chrome' : undefined}
              />
            ) : br === 'chrome' || br === 'edge' ? (
              <Steps
                title="ติดตั้งบนคอม"
                steps={[
                  <>
                    กดไอคอนติดตั้ง <MonitorDown size={16} aria-hidden="true" /> ทางขวาของช่อง URL
                  </>,
                  'กด ติดตั้ง',
                  'แอปจะเปิดเป็นหน้าต่างของตัวเอง',
                ]}
                note="ถ้าไม่เห็นไอคอน: กดเมนู ⋮ หรือ ··· > แอป > ติดตั้งจดตังค์"
              />
            ) : (
              <Steps title="ใช้ Chrome หรือ Edge" steps={['เบราว์เซอร์นี้ติดตั้งแอปไม่ได้', 'เปิดลิงก์นี้ใน Chrome หรือ Edge', 'กดไอคอนติดตั้งทางขวาของช่อง URL']} />
            )}

            {said && offer === false && !inApp && dev !== 'ios' && (
              <p className="muted small">หน้าต่างติดตั้งเด้งได้ครั้งเดียว ให้ติดตั้งผ่านเมนูตามขั้นข้างบน หรือรีเฟรชหน้านี้</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Steps({ title, steps, note }: { title: string; steps: ReactNode[]; note?: string }) {
  return (
    <section className="gate-steps" aria-label={title}>
      <h2 className="card-title">{title}</h2>
      <ol>
        {steps.map((s, i) => (
          <li key={i}>
            <span className="gate-num">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {note && <p className="muted small">{note}</p>}
    </section>
  );
}
