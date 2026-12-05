import { useRegisterSW } from 'virtual:pwa-register/react';

/** Shows a bar when a new version is ready. Nothing reloads by itself. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <div className="update-bar" role="status">
      <span>มีเวอร์ชันใหม่</span>
      <button type="button" className="btn btn-quiet" onClick={() => setNeedRefresh(false)}>
        ไว้ก่อน
      </button>
      <button type="button" className="btn btn-main" onClick={() => void updateServiceWorker(true)}>
        อัปเดต
      </button>
    </div>
  );
}
