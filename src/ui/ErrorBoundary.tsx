import { Component, type ReactNode } from 'react';

/**
 * If anything breaks while drawing, show a way back instead of a blank or frozen screen.
 * A failed file load after an update (old cache) is fixed by a reload.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('App crashed:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="auth">
        <div className="auth-card">
          <h1 className="q-title">มีบางอย่างผิดพลาด</h1>
          <p className="muted">ข้อมูลที่จดไว้ยังอยู่ครบ กดโหลดใหม่เพื่อใช้ต่อ</p>
          <button type="button" className="btn btn-main wide" onClick={() => window.location.reload()}>
            โหลดใหม่
          </button>
        </div>
      </main>
    );
  }
}
