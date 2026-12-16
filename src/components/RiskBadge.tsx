import { AlertOctagon, AlertTriangle, CheckCircle2, Flame } from 'lucide-react';
import { RiskLevel } from '../types/peat';

interface RiskBadgeProps {
  level: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
}

const STYLE_MAP: Record<RiskLevel, string> = {
  Rendah: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Sedang: 'bg-amber-100 text-amber-900 border-amber-300',
  Tinggi: 'bg-orange-100 text-orange-950 border-orange-300',
  Ekstrem: 'bg-red-100 text-red-950 border-red-300',
};

export function RiskBadge({ level, size = 'md' }: RiskBadgeProps) {
  const Icon =
    level === 'Rendah'
      ? CheckCircle2
      : level === 'Sedang'
        ? AlertTriangle
        : level === 'Tinggi'
          ? AlertOctagon
          : Flame;

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs gap-1'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm gap-2 font-bold'
        : 'px-2.5 py-1 text-xs gap-1.5 font-semibold';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold ${STYLE_MAP[level]} ${sizeClasses}`}
    >
      <Icon className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
      <span>{level}</span>
    </span>
  );
}
