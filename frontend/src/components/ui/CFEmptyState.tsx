import React from 'react';
import { CFCard } from './CFCard';
import { CFButton } from './CFButton';

export interface CFEmptyStateProps {
  icon: React.ReactNode | React.ComponentType<any>;
  title: string;
  description: string;
  action?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const CFEmptyState: React.FC<CFEmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  actionLabel,
  onAction,
  className = '',
}) => {
  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    const IconComp = icon as React.ComponentType<any>;
    return <IconComp className="w-7 h-7" />;
  };

  return (
    <CFCard
      variant="glass"
      className={`p-10 md:p-14 text-center flex flex-col items-center justify-center space-y-4 border-dashed border-white/10 ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-primary/20 to-brand-secondary/10 border border-brand-primary/30 flex items-center justify-center text-indigo-400 shadow-inner">
        {renderIcon()}
      </div>

      <div className="space-y-1.5 max-w-md">
        <h3 className="text-base md:text-lg font-bold text-white tracking-tight">{title}</h3>
        <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{description}</p>
      </div>

      {action ? (
        <div className="pt-2">{action}</div>
      ) : actionLabel && onAction ? (
        <div className="pt-2">
          <CFButton variant="primary" onClick={onAction}>
            {actionLabel}
          </CFButton>
        </div>
      ) : null}
    </CFCard>
  );
};
