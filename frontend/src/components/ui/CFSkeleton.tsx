import React from 'react';

export interface CFSkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular' | 'card';
  height?: string | number;
  width?: string | number;
}

export const CFSkeleton: React.FC<CFSkeletonProps> = ({
  className = '',
  variant = 'rectangular',
  height,
  width,
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'circular':
        return 'rounded-full';
      case 'text':
        return 'h-4 rounded-md my-1';
      case 'card':
        return 'h-44 rounded-cf-lg';
      case 'rectangular':
      default:
        return 'rounded-cf-md';
    }
  };

  const style: React.CSSProperties = {};
  if (height) style.height = height;
  if (width) style.width = width;

  return (
    <div
      style={style}
      className={`bg-surface-elevated/40 animate-pulse border border-surface-border/40 ${getVariantStyles()} ${className}`}
    />
  );
};
