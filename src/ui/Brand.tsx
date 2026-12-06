import { Landmark } from 'lucide-react';

/** The first app's mark: navy tile with a bank icon, "Money Tracker / Personal Ledger". */
export function Brand({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const box = size === 'lg' ? 56 : 32;
  return (
    <span className={`brand-mark brand-${size}`}>
      <span className="brand-tile" style={{ width: box, height: box }} aria-hidden="true">
        <Landmark size={Math.round(box * 0.5)} strokeWidth={2} />
      </span>
      <span className="brand-words">
        <span className="brand-name">Money Tracker</span>
        <span className="brand-sub">Personal Ledger</span>
      </span>
    </span>
  );
}
