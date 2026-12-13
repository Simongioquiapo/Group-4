import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(function Textarea(
  { className, label, error, id, ...rest },
  ref
) {
  const textareaId = id ?? `ta-${rest.name ?? Math.random().toString(36).slice(2, 8)}`;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={textareaId} className="block text-sm text-text-sub mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        ref={ref}
        className={cn(
          'w-full bg-bg border rounded-lg px-3 py-2.5 text-sm text-text-main placeholder:text-text-sub/60',
          'focus:outline-none focus:border-primary transition resize-y min-h-[80px]',
          error ? 'border-red-500/60' : 'border-border',
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
});