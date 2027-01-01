import { cn } from '../../utils/formatters';

const variants = {
  primary: 'bg-df-accent hover:bg-df-accentHover text-white border border-transparent shadow-sm',
  secondary: 'bg-df-card hover:bg-df-surface text-df-text border border-df-border',
  ghost: 'bg-transparent hover:bg-df-surface text-df-muted hover:text-df-text border border-transparent',
  danger: 'bg-df-danger/10 hover:bg-df-danger/15 text-df-danger border border-df-danger/25',
};

const sizes = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-10 px-4 text-sm gap-2',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={cn(
      'inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-df-accent/40 disabled:opacity-50 disabled:cursor-not-allowed',
      variants[variant],
      sizes[size],
      className
    )}
    {...props}
  >
    {loading && (
      <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
    )}
    {children}
  </button>
);
