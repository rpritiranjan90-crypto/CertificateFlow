import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface CFModalProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const CFModal: React.FC<CFModalProps> = ({
  isOpen,
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'md',
  children,
  footer,
}) => {
  const activeOpen = isOpen !== undefined ? isOpen : (open || false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeOpen) {
        onClose();
      }
    };
    if (activeOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeOpen, onClose]);

  if (!activeOpen) return null;

  const getMaxWidthClass = () => {
    switch (maxWidth) {
      case 'sm':
        return 'max-w-sm';
      case 'lg':
        return 'max-w-2xl';
      case 'xl':
        return 'max-w-4xl';
      case '2xl':
      case '4xl':
        return 'max-w-5xl';
      case 'md':
      default:
        return 'max-w-lg';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cf-modal-title"
        className={`relative w-full ${getMaxWidthClass()} rounded-cf-lg bg-surface-card border border-surface-border p-6 shadow-2xl z-10 transition-all transform animate-in fade-in zoom-in-95 duration-200`}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-surface-border">
          <div className="space-y-1">
            <h2 id="cf-modal-title" className="text-lg font-bold text-white tracking-tight">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-cf-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="py-4 max-h-[75vh] overflow-y-auto">{children}</div>

        {/* Footer */}
        {footer && <div className="pt-4 border-t border-surface-border flex justify-end space-x-3">{footer}</div>}
      </div>
    </div>
  );
};
