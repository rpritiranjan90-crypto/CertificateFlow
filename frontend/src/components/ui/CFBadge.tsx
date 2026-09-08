import React from 'react';

export interface CFBadgeProps {
  variant?: 'success' | 'warning' | 'error' | 'danger' | 'info' | 'neutral' | 'brand';
  size?: 'sm' | 'md';
  pulse?: boolean;
  dot?: boolean;
  label?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export const CFBadge: React.FC<CFBadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  pulse = false,
  dot = false,
  label,
  children,
  className = '',
}) => {
  const effectiveContent = children || label;
  const showDot = pulse || dot;

  const getStyles = () => {
    switch (variant) {
      case 'success':
        return {
          container: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          dot: 'bg-emerald-400',
        };
      case 'warning':
        return {
          container: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          dot: 'bg-amber-400',
        };
      case 'danger':
      case 'error':
        return {
          container: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
          dot: 'bg-rose-400',
        };
      case 'info':
        return {
          container: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          dot: 'bg-cyan-400',
        };
      case 'brand':
        return {
          container: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
          dot: 'bg-indigo-400',
        };
      case 'neutral':
      default:
        return {
          container: 'bg-surface-elevated/80 text-slate-300 border-surface-border',
          dot: 'bg-slate-400',
        };
    }
  };

  const styles = getStyles();
  const sizeClasses = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${styles.container} ${sizeClasses} ${className}`}
    >
      {showDot && (
        <span className="relative flex h-1.5 w-1.5 mr-1.5">
          {pulse && (
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${styles.dot}`}
            />
          )}
          <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${styles.dot}`} />
        </span>
      )}
      {effectiveContent}
    </span>
  );
};
