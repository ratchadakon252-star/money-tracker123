import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

interface ToastItem {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
  tone: 'info' | 'error';
}

interface ToastApi {
  show: (text: string, opts?: { action?: ToastItem['action']; tone?: ToastItem['tone'] }) => void;
}

const Ctx = createContext<ToastApi>({ show: () => undefined });

export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<ToastItem | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const next = useRef(1);

  const show = useCallback<ToastApi['show']>((text, opts) => {
    window.clearTimeout(timer.current);
    const id = next.current++;
    setItem({ id, text, action: opts?.action, tone: opts?.tone ?? 'info' });
    // Undo stays longer so there is time to reach it.
    timer.current = window.setTimeout(() => setItem((i) => (i?.id === id ? null : i)), opts?.action ? 6000 : 3500);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div className="toast-zone" role="status" aria-live="polite">
        {item && (
          <div className={`toast ${item.tone === 'error' ? 'toast-error' : ''}`} key={item.id}>
            <span>{item.text}</span>
            {item.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  item.action?.run();
                  setItem(null);
                }}
              >
                {item.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
