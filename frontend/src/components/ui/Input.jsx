import { forwardRef } from 'react';
import { cn } from '../../utils/formatters';

export const Input = forwardRef(({ label, error, className = '', ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium text-df-muted">{label}</label>}
    <input
      ref={ref}
      className={cn(
        'w-full h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text placeholder:text-df-muted/60 focus:outline-none focus:border-df-accent transition-colors',
        error && 'border-df-danger',
        className
      )}
      {...props}
    />
    {error && <p className="text-xs text-df-danger">{error}</p>}
  </div>
));

export const Textarea = forwardRef(({ label, error, className = '', rows = 3, ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium text-df-muted">{label}</label>}
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        'w-full px-3 py-2 rounded-lg bg-df-surface border border-df-border text-sm text-df-text placeholder:text-df-muted/60 focus:outline-none focus:border-df-accent transition-colors resize-y',
        error && 'border-df-danger',
        className
      )}
      {...props}
    />
    {error && <p className="text-xs text-df-danger">{error}</p>}
  </div>
));

export const Select = forwardRef(({ label, error, children, className = '', ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium text-df-muted">{label}</label>}
    <select
      ref={ref}
      className={cn(
        'w-full h-9 px-3 rounded-lg bg-df-surface border border-df-border text-sm text-df-text focus:outline-none focus:border-df-accent transition-colors',
        error && 'border-df-danger',
        className
      )}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-xs text-df-danger">{error}</p>}
  </div>
));
