import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: 'default' | 'primary' | 'warning' | 'danger';
  hint?: string;
}

const toneStyles: Record<NonNullable<Props['tone']>, { ring: string; icon: string }> = {
  default: { ring: 'border-border', icon: 'text-text-sub' },
  primary: { ring: 'border-primary/30', icon: 'text-primary' },
  warning: { ring: 'border-amber-500/30', icon: 'text-amber-400' },
  danger: { ring: 'border-red-500/30', icon: 'text-red-400' },
};

export function KpiCard({ label, value, icon: Icon, tone = 'default', hint }: Props) {
  const styles = toneStyles[tone];
  return (
    <div className={cn('bg-card border rounded-xl p-5', styles.ring)}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-sub">{label}</span>
        <Icon className={cn('w-4 h-4', styles.icon)} />
      </div>
      <div className="text-2xl font-semibold text-text-main mt-2 tabular-nums">
        {value}
      </div>
      {hint && <div className="text-xs text-text-sub mt-1">{hint}</div>}
    </div>
  );
}