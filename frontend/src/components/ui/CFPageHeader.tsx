import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface CFPageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const CFPageHeader: React.FC<CFPageHeaderProps> = ({
  title,
  subtitle,
  description,
  breadcrumbs,
  badge,
  actions,
  className = '',
}) => {
  const effectiveSubtitle = subtitle || description;

  return (
    <div className={`space-y-3 pb-4 border-b border-surface-border/60 ${className}`}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-xs text-slate-400">
          {breadcrumbs.map((item, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />}
                {item.href && !isLast ? (
                  <Link to={item.href} className="hover:text-slate-200 transition-colors">
                    {item.label}
                  </Link>
                ) : (
                  <span className={isLast ? 'text-slate-200 font-medium' : ''}>{item.label}</span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">{title}</h1>
            {badge && <div>{badge}</div>}
          </div>
          {effectiveSubtitle && (
            <p className="text-xs md:text-sm text-slate-400 max-w-3xl leading-relaxed">
              {effectiveSubtitle}
            </p>
          )}
        </div>

        {actions && <div className="flex items-center space-x-3 flex-shrink-0">{actions}</div>}
      </div>
    </div>
  );
};
