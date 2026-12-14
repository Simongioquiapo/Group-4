import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { className, label, error, hint, leftIcon, id, ...rest },
  ref
) {
  const inputId = id ?? `input-${rest.name ?? Math.random().toString(36).slice(2, 8)}`;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm text-text-sub mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-sub">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'w-full bg-bg border rounded-lg py-2.5 text-sm text-text-main placeholder:text-text-sub/60',
            'focus:outline-none focus:border-primary transition',
            '[color-scheme:dark] dark:[color-scheme:dark]',
            leftIcon ? 'pl-9 pr-3' : 'px-3',
            error ? 'border-red-500/60' : 'border-border',
            className
          )}
          {...rest}
        />
      </div>
      {error ? (
        <p className="text-xs text-red-400 mt-1">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-sub mt-1">{hint}</p>
      ) : null}
    </div>
  );
});