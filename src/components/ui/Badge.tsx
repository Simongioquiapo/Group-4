import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

interface Props {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}

const tones: Record<Tone, string> = {
  success: 'bg-primary/10 text-primary border-primary/30',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  danger: 'bg-red-500/10 text-red-400 border-red-500/30',
  neutral: 'bg-border/40 text-text-sub border-border',
  info: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
};

export function Badge({ children, tone = 'neutral', className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}