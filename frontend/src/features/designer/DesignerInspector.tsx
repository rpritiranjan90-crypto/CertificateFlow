import React from 'react';
import {
  FormatBold,
  FormatItalic,
  FormatAlignLeft,
  FormatAlignCenter,
  FormatAlignRight,
  DeleteOutline,
  Tune,
  LayersClear,
} from '@mui/icons-material';
import { CFButton, CFBadge } from '@/components/ui';

import { TemplateField, TypographyConfig } from '../../types/template';

interface DesignerInspectorProps {
  selectedField: TemplateField | null;
  onUpdateField: (updated: Partial<TemplateField>) => void;
  onUpdateTypography: (updatedTypo: Partial<TypographyConfig>) => void;
  onDeleteField: (id: string) => void;
}

const FONT_FAMILIES = [
  { label: 'Inter (Modern Sans)', value: 'Inter' },
  { label: 'Roboto (Clean Sans)', value: 'Roboto' },
  { label: 'Playfair Display (Classic Serif)', value: 'Playfair Display' },
  { label: 'Cinzel (Formal Roman)', value: 'Cinzel' },
  { label: 'Montserrat (Geometric)', value: 'Montserrat' },
  { label: 'Merriweather (Editorial)', value: 'Merriweather' },
  { label: 'Great Vibes (Calligraphy / Script)', value: 'Great Vibes' },
  { label: 'Oswald (Impactful Sans)', value: 'Oswald' },
];

const PRESET_COLORS = [
  '#000000',
  '#1E293B',
  '#475569',
  '#6366F1',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#A855F7',
  '#FFFFFF',
];

export const DesignerInspector: React.FC<DesignerInspectorProps> = ({
  selectedField,
  onUpdateField,
  onUpdateTypography,
  onDeleteField,
}) => {
  if (!selectedField) {
    return (
      <aside className="w-80 cf-glass border-l border-surface-border h-[calc(100vh-64px)] p-6 flex flex-col items-center justify-center text-center flex-shrink-0 z-10 select-none">
        <div className="w-12 h-12 rounded-cf-md bg-white/5 border border-white/10 flex items-center justify-center text-slate-500 mb-3">
          <LayersClear sx={{ fontSize: 24 }} />
        </div>
        <h3 className="text-sm font-bold text-slate-300">No Layer Selected</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-[200px] leading-relaxed">
          Select any text field or QR placeholder on the canvas to configure typography and coordinates.
        </p>
      </aside>
    );
  }

  const typo = selectedField.typography || {};
  const isBold = typo.font_weight === 'bold' || typo.font_weight === '700' || typo.font_weight === '800';
  const isItalic = typo.font_style === 'italic';

  return (
    <aside className="w-80 cf-glass border-l border-surface-border h-[calc(100vh-64px)] overflow-y-auto p-4 flex flex-col gap-5 flex-shrink-0 z-10 select-none">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-cf-sm bg-brand-primary/10 text-brand-light border border-brand-primary/20">
            <Tune sx={{ fontSize: 16 }} />
          </div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Field Properties</h3>
        </div>
        <CFBadge variant="brand" size="sm">
          {selectedField.field_key}
        </CFBadge>
      </div>

      {/* 1. Label & Sample Text */}
      <div className="space-y-3">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-300">Field Label</label>
          <input
            type="text"
            value={selectedField.label || ''}
            onChange={(e) => onUpdateField({ label: e.target.value })}
            className="w-full px-3 py-2 rounded-cf-sm cf-glass-input text-xs text-slate-100 placeholder-slate-500"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-300">Sample Text</label>
          <input
            type="text"
            value={selectedField.default_text || ''}
            onChange={(e) => onUpdateField({ default_text: e.target.value })}
            placeholder={`{{${selectedField.field_key}}}`}
            className="w-full px-3 py-2 rounded-cf-sm cf-glass-input text-xs text-slate-100 placeholder-slate-500"
          />
        </div>
      </div>

      <div className="border-t border-surface-border" />

      {/* 2. Typography Settings */}
      <div className="space-y-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
          Typography & Styling
        </span>

        {/* Font Family */}
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-300">Font Family</label>
          <select
            value={typo.font_family || 'Inter'}
            onChange={(e) => onUpdateTypography({ font_family: e.target.value })}
            className="w-full px-3 py-2 rounded-cf-sm cf-glass-input text-xs text-slate-100"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value} className="bg-surface-elevated text-white">
                {f.label}
              </option>
            ))}
          </select>
        </div>

        {/* Font Size */}
        <div className="space-y-1">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Font Size</span>
            <span className="text-white font-mono font-bold">{typo.font_size || 24}px</span>
          </div>
          <input
            type="range"
            min={10}
            max={120}
            value={typo.font_size || 24}
            onChange={(e) => onUpdateTypography({ font_size: Number(e.target.value) })}
            className="w-full accent-brand-primary h-1.5 bg-surface-elevated rounded-lg cursor-pointer"
          />
        </div>

        {/* Style & Alignment Controls */}
        <div className="grid grid-cols-2 gap-2">
          {/* Bold & Italic */}
          <div className="flex items-center bg-surface-card border border-surface-border rounded-cf-sm p-0.5">
            <button
              onClick={() => onUpdateTypography({ font_weight: isBold ? 'normal' : 'bold' })}
              className={`flex-1 py-1 flex items-center justify-center rounded transition-colors cursor-pointer ${
                isBold ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FormatBold sx={{ fontSize: 16 }} />
            </button>
            <button
              onClick={() => onUpdateTypography({ font_style: isItalic ? 'normal' : 'italic' })}
              className={`flex-1 py-1 flex items-center justify-center rounded transition-colors cursor-pointer ${
                isItalic ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FormatItalic sx={{ fontSize: 16 }} />
            </button>
          </div>

          {/* Alignment */}
          <div className="flex items-center bg-surface-card border border-surface-border rounded-cf-sm p-0.5">
            {(['left', 'center', 'right'] as const).map((align) => {
              const isSelected = (typo.alignment || 'left') === align;
              const Icon =
                align === 'left'
                  ? FormatAlignLeft
                  : align === 'center'
                  ? FormatAlignCenter
                  : FormatAlignRight;
              return (
                <button
                  key={align}
                  onClick={() => onUpdateTypography({ alignment: align })}
                  className={`flex-1 py-1 flex items-center justify-center rounded transition-colors cursor-pointer ${
                    isSelected ? 'bg-brand-primary text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon sx={{ fontSize: 16 }} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Color Palette */}
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold text-slate-300">Text Color</label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => onUpdateTypography({ color: c })}
                style={{ backgroundColor: c }}
                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                  typo.color === c ? 'ring-2 ring-brand-primary scale-110 border-white' : 'border-slate-700 hover:scale-110'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center space-x-2 pt-1">
            <input
              type="color"
              value={typo.color || '#000000'}
              onChange={(e) => onUpdateTypography({ color: e.target.value })}
              className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
            />
            <input
              type="text"
              value={typo.color || '#000000'}
              onChange={(e) => onUpdateTypography({ color: e.target.value })}
              className="flex-grow px-2.5 py-1.5 rounded-cf-sm cf-glass-input text-xs text-slate-100 font-mono"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-surface-border" />

      {/* 3. Coordinates & Layout */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
          Canvas Coordinates
        </span>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="block text-[10px] text-slate-400 font-mono">X Position (px)</label>
            <input
              type="number"
              value={Math.round(selectedField.x)}
              onChange={(e) => onUpdateField({ x: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-cf-sm cf-glass-input text-xs text-slate-100 font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] text-slate-400 font-mono">Y Position (px)</label>
            <input
              type="number"
              value={Math.round(selectedField.y)}
              onChange={(e) => onUpdateField({ y: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-cf-sm cf-glass-input text-xs text-slate-100 font-mono"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-surface-border" />

      {/* 4. Delete Action */}
      {selectedField.id && (
        <CFButton
          variant="danger"
          size="sm"
          onClick={() => onDeleteField(selectedField.id!)}
          icon={<DeleteOutline sx={{ fontSize: 16 }} />}
          className="w-full"
        >
          Remove Layer
        </CFButton>
      )}
    </aside>
  );
};
