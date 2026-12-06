/** App mark: น้องฝน icon tile + "จดตังค์". */
export function Brand({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const box = size === 'lg' ? 56 : 34;
  return (
    <span className={`brand-mark brand-${size}`}>
      <img className="brand-tile" src="/icon-192.png" alt="" width={box} height={box} />
      <span className="brand-words">
        <span className="brand-name">จดตังค์</span>
        <span className="brand-sub">บันทึกรายรับรายจ่าย</span>
      </span>
    </span>
  );
}

export type MascotPose = 'wave' | 'standing' | 'thinking' | 'sparkle' | 'sitting' | 'jump';

/** น้องฝน, the app's helper. Decorative: the words next to her carry the meaning. */
export function Mascot({ pose, size = 160, className }: { pose: MascotPose; size?: number; className?: string }) {
  return (
    <img
      className={`mascot ${className ?? ''}`}
      src={`/mascot/${pose}.png`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
