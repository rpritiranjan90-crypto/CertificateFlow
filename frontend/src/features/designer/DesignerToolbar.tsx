import React from 'react';
import {
  ArrowBack,
  Save,
  Visibility,
  ZoomIn,
  ZoomOut,
  RestartAlt,
} from '@mui/icons-material';
import { CFButton, CFBadge } from '@/components/ui';

interface DesignerToolbarProps {
  templateName: string;
  projectName: string;
  isDirty: boolean;
  isSaving: boolean;
  zoom: number;
  onBack: () => void;
  onSave: () => void;
  onPreview: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
}

export const DesignerToolbar: React.FC<DesignerToolbarProps> = ({
  templateName,
  projectName,
  isDirty,
  isSaving,
  zoom,
  onBack,
  onSave,
  onPreview,
  onZoomIn,
  onZoomOut,
  onZoomReset,
}) => {
  return (
    <header className="h-16 border-b border-surface-border cf-glass px-4 sm:px-6 flex items-center justify-between z-20 select-none">
      {/* Left: Back & Template Meta */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onBack}
          title="Back to Templates"
          className="p-2 rounded-cf-sm bg-surface-elevated/80 hover:bg-surface-elevated text-slate-300 hover:text-white border border-surface-border transition-colors cursor-pointer"
        >
          <ArrowBack sx={{ fontSize: 18 }} />
        </button>

        <div className="space-y-0.5">
          <div className="flex items-center space-x-2">
            <h2 className="text-sm font-bold text-white tracking-tight truncate max-w-xs md:max-w-md">
              {templateName}
            </h2>
            <CFBadge variant={isDirty ? 'warning' : 'success'} size="sm" pulse={isDirty}>
              {isDirty ? 'Unsaved Changes' : 'Saved'}
            </CFBadge>
          </div>
          <p className="text-[11px] text-slate-400">Project: {projectName}</p>
        </div>
      </div>

      {/* Center: Canvas Zoom Controls */}
      <div className="flex items-center space-x-1 bg-surface-card border border-surface-border rounded-cf-md p-1 shadow-inner">
        <button
          onClick={onZoomOut}
          title="Zoom Out"
          className="p-1.5 rounded-cf-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <ZoomOut sx={{ fontSize: 18 }} />
        </button>

        <span className="text-xs font-mono font-semibold text-slate-200 px-2 min-w-[50px] text-center">
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={onZoomIn}
          title="Zoom In"
          className="p-1.5 rounded-cf-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <ZoomIn sx={{ fontSize: 18 }} />
        </button>

        <button
          onClick={onZoomReset}
          title="Reset Zoom (Fit)"
          className="p-1.5 rounded-cf-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer border-l border-surface-border pl-2"
        >
          <RestartAlt sx={{ fontSize: 18 }} />
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center space-x-2.5">
        <CFButton
          variant="glass"
          size="sm"
          onClick={onPreview}
          icon={<Visibility sx={{ fontSize: 16 }} />}
        >
          Live Preview
        </CFButton>

        <CFButton
          variant="primary"
          size="sm"
          onClick={onSave}
          loading={isSaving}
          icon={<Save sx={{ fontSize: 16 }} />}
        >
          Save Template
        </CFButton>
      </div>
    </header>
  );
};
