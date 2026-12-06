import type { CSSProperties } from 'react';
import {
  BadgePercent,
  Briefcase,
  Car,
  CircleDollarSign,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Laptop,
  Package,
  Plane,
  ShoppingBag,
  Smartphone,
  Store,
  Users,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { TxType } from '../types';
import { categoryOf } from '../lib/categories';

const ICONS: Record<string, LucideIcon> = {
  food: Utensils,
  transport: Car,
  shopping: ShoppingBag,
  home: House,
  phone: Smartphone,
  health: HeartPulse,
  fun: Plane,
  family: Users,
  study: GraduationCap,
  work: Briefcase,
  'other-out': Package,
  salary: Wallet,
  sales: Store,
  commission: BadgePercent,
  extra: Laptop,
  gift: Gift,
  'other-in': CircleDollarSign,
};

/** Coloured round chip with the category icon, like the old app. */
export function CategoryIcon({ id, type, size = 36 }: { id: string; type: TxType; size?: number }) {
  const c = categoryOf(id, type);
  const Icon = ICONS[c.id] ?? Package;
  return (
    <span
      className="cat-icon"
      style={{ '--cat': c.color, width: size, height: size } as CSSProperties}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={2} />
    </span>
  );
}
