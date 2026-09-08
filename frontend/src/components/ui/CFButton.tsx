import React from 'react';
import { Loader2 } from 'lucide-react';

export interface CFButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'glass' | 'danger' | 'ghost' | 'ai';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  children?: React.ReactNode;
}

export const CFButton: React.FC<CFButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  startIcon,
  endIcon,
  className = '',
  disabled,
  children,
  ...props
}) => {
  const effectiveIcon = startIcon || icon;

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return 'px-3 py-1.5 text-xs rounded-cf-sm gap-1.5';
      case 'lg':
        return 'px-6 py-3 text-base rounded-cf-md gap-2.5';
      case 'md':
      default:
        return 'px-4 py-2 text-sm rounded-cf-md gap-2';
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return 'bg-surface-elevated hover:bg-surface-elevated/80 text-slate-200 border border-surface-border shadow-sm';
      case 'glass':
        return 'cf-glass hover:bg-surface-elevated/90 text-slate-100 hover:border-white/20 shadow-glass-sm';
      case 'danger':
        return 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:border-rose-500/50';
      case 'ghost':
        return 'bg-transparent hover:bg-white/5 text-slate-300 hover:text-white';
      case 'ai':
        return 'bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 hover:opacity-95 text-white shadow-md shadow-indigo-500/20 font-semibold';
      case 'primary':
      default:
        return 'bg-gradient-to-r from-brand-primary to-brand-hover hover:from-brand-primary/95 hover:to-brand-hover/95 text-white shadow-md shadow-brand-primary/25 font-semibold';
    }
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-180 select-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${getSizeStyles()} ${getVariantStyles()} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        effectiveIcon && <span className="flex-shrink-0 flex items-center justify-center">{effectiveIcon}</span>
      )}
      {children}
      {!loading && endIcon && <span className="flex-shrink-0 flex items-center justify-center">{endIcon}</span>}
    </button>
  );
};
