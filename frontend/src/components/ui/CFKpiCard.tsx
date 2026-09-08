import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { CFCard } from './CFCard';

export interface CFKpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: {
    value: string | number;
    isPositive?: boolean;
  };
  icon: LucideIcon;
  accentColor?: 'indigo' | 'cyan' | 'purple' | 'emerald' | 'amber';
  loading?: boolean;
}

export const CFKpiCard: React.FC<CFKpiCardProps> = ({
  title,
  value,
  subtitle,
  change,
  icon: Icon,
  accentColor = 'indigo',
  loading = false,
}) => {
  const getAccentStyles = () => {
    switch (accentColor) {
      case 'cyan':
        return {
          iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          aura: 'from-cyan-500/10 via-transparent to-transparent',
        };
      case 'purple':
        return {
          iconBg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
          aura: 'from-purple-500/10 via-transparent to-transparent',
        };
      case 'emerald':
        return {
          iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          aura: 'from-emerald-500/10 via-transparent to-transparent',
        };
      case 'amber':
        return {
          iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          aura: 'from-amber-500/10 via-transparent to-transparent',
        };
      case 'indigo':
      default:
        return {
          iconBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
          aura: 'from-indigo-500/10 via-transparent to-transparent',
        };
    }
  };

  const styles = getAccentStyles();

  return (
    <CFCard enableTilt glowOnHover className="relative overflow-hidden p-5 md:p-6 group">
      {/* Ambient Top Glow Aura */}
      <div
        className={`absolute -top-12 -right-12 w-32 h-32 rounded-full bg-gradient-to-br ${styles.aura} blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-300`}
      />

      <div className="relative z-10 flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          {loading ? (
            <div className="h-8 w-24 bg-surface-elevated/60 animate-pulse rounded-md" />
          ) : (
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl md:text-3xl font-extrabold tracking-tight text-white font-sans">
                {value}
              </span>
              {change && (
                <span
                  className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
                    change.isPositive
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {change.isPositive ? (
                    <TrendingUp className="w-3 h-3 mr-1" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1" />
                  )}
                  {change.value}
                </span>
              )}
            </div>
          )}
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>

        <div className={`p-3 rounded-cf-md border ${styles.iconBg} shadow-sm group-hover:scale-105 transition-transform`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </CFCard>
  );
};
