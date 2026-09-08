import React, { useRef, useState } from 'react';

export interface CFCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'glass' | 'elevated' | 'card' | 'interactive';
  enableTilt?: boolean;
  glowOnHover?: boolean;
  glow?: boolean;
  hover?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const CFCard: React.FC<CFCardProps> = ({
  variant = 'glass',
  enableTilt = false,
  glowOnHover = false,
  glow = false,
  hover = true,
  className = '',
  children,
  ...props
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({});
  const shouldGlow = glowOnHover || glow;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableTilt || !cardRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Constrain tilt to max ±2.5 degrees for subtle, professional depth
    const rotateX = ((y - centerY) / centerY) * -2.5;
    const rotateY = ((x - centerX) / centerX) * 2.5;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`,
    });
  };

  const handlePointerLeave = () => {
    if (enableTilt) {
      setTiltStyle({
        transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
      });
    }
  };

  const getVariantClasses = () => {
    switch (variant) {
      case 'elevated':
        return 'cf-glass-elevated shadow-glass-md';
      case 'interactive':
        return 'cf-glass cf-card-3d cursor-pointer hover:border-brand-light/30';
      case 'card':
        return 'bg-surface-card border border-surface-border';
      case 'glass':
      default:
        return 'cf-glass shadow-glass-sm';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={tiltStyle}
      className={`rounded-cf-lg transition-all duration-200 ${getVariantClasses()} ${
        shouldGlow ? 'hover:shadow-aurora-glow' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
