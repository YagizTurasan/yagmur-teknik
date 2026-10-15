import { forwardRef, type InputHTMLAttributes } from 'react';
import clsx from 'clsx';

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className, label, description, id, ...props },
  ref,
) {
  const checkboxId = id ?? props.name ?? label;

  return (
    <label
      htmlFor={checkboxId}
      className={clsx(
        'flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:bg-surface-hover',
        className,
      )}
    >
      <input
        ref={ref}
        id={checkboxId}
        type="checkbox"
        className="mt-0.5 h-4.5 w-4.5 shrink-0 rounded border-border text-accent-600 focus-visible:ring-2 focus-visible:ring-accent-500"
        {...props}
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-text">{label}</span>
        {description && <span className="text-xs text-text-muted">{description}</span>}
      </span>
    </label>
  );
});
