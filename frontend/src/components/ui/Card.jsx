import { cn } from '../../utils/formatters';

export const Card = ({ children, className = '', padding = 'p-5', interactive = false, ...props }) => (
  <div
    className={cn(
      'rounded-xl bg-df-card border border-df-border df-paper-shadow',
      interactive && 'df-interactive-card',
      padding,
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const Badge = ({ children, className = '' }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border border-df-border bg-df-surface text-df-muted',
      className
    )}
  >
    {children}
  </span>
);

export const Skeleton = ({ className = 'h-4 w-full' }) => (
  <div className={cn('animate-pulse rounded-md bg-df-surface', className)} />
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl border border-dashed border-df-border">
    {Icon && (
      <div className="w-10 h-10 rounded-lg bg-df-surface border border-df-border flex items-center justify-center text-df-muted mb-3">
        <Icon className="w-5 h-5" />
      </div>
    )}
    <h3 className="text-sm font-medium text-df-text">{title}</h3>
    {description && <p className="text-xs text-df-muted mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
