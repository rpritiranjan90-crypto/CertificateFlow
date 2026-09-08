import React, { useRef } from 'react';
import {
  CloudUpload,
  PersonOutline,
  SchoolOutlined,
  CalendarTodayOutlined,
  QrCode2Outlined,
  BusinessOutlined,
  TextFieldsOutlined,
  DeleteOutline,
  LayersOutlined,
  AspectRatio,
} from '@mui/icons-material';
import { Loader2 } from 'lucide-react';
import { CFBadge } from '@/components/ui';

import { SupportedFieldKey, TemplateField } from '../../types/template';

interface DesignerFieldPaletteProps {
  hasBackground: boolean;
  bgWidth: number | null;
  bgHeight: number | null;
  isUploadingBg: boolean;
  fields: TemplateField[];
  selectedFieldId: string | null;
  onUploadBackground: (file: File) => void;
  onAddField: (key: SupportedFieldKey) => void;
  onSelectField: (id: string) => void;
  onDeleteField: (id: string) => void;
}

interface PaletteItem {
  key: SupportedFieldKey;
  label: string;
  placeholder: string;
  icon: React.ReactNode;
  color: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  {
    key: 'recipient_name',
    label: 'Recipient Name',
    placeholder: '{{recipient_name}}',
    icon: <PersonOutline sx={{ fontSize: 18 }} />,
    color: '#818CF8',
  },
  {
    key: 'course_name',
    label: 'Course / Event Name',
    placeholder: '{{course_name}}',
    icon: <SchoolOutlined sx={{ fontSize: 18 }} />,
    color: '#38BDF8',
  },
  {
    key: 'date',
    label: 'Date of Issue',
    placeholder: '{{date}}',
    icon: <CalendarTodayOutlined sx={{ fontSize: 18 }} />,
    color: '#34D399',
  },
  {
    key: 'certificate_id',
    label: 'Certificate ID / QR',
    placeholder: '{{certificate_id}}',
    icon: <QrCode2Outlined sx={{ fontSize: 18 }} />,
    color: '#FBBF24',
  },
  {
    key: 'organization_name',
    label: 'Organization Name',
    placeholder: '{{organization_name}}',
    icon: <BusinessOutlined sx={{ fontSize: 18 }} />,
    color: '#F472B6',
  },
  {
    key: 'custom_text',
    label: 'Custom Text',
    placeholder: '{{custom_text}}',
    icon: <TextFieldsOutlined sx={{ fontSize: 18 }} />,
    color: '#A78BFA',
  },
];

export const DesignerFieldPalette: React.FC<DesignerFieldPaletteProps> = ({
  hasBackground,
  bgWidth,
  bgHeight,
  isUploadingBg,
  fields,
  selectedFieldId,
  onUploadBackground,
  onAddField,
  onSelectField,
  onDeleteField,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadBackground(e.target.files[0]);
    }
  };

  return (
    <aside className="w-80 cf-glass border-r border-surface-border h-[calc(100vh-64px)] overflow-y-auto p-4 flex flex-col gap-5 flex-shrink-0 z-10 select-none">
      {/* 1. Background Image Upload Section */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Certificate Background
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        <div
          onClick={() => !isUploadingBg && fileInputRef.current?.click()}
          className={`p-4 rounded-cf-md border-2 border-dashed transition-all duration-200 text-center cursor-pointer ${
            isUploadingBg
              ? 'border-brand-primary bg-brand-primary/10'
              : 'border-surface-border bg-surface-card/60 hover:border-brand-light/60 hover:bg-surface-elevated/50'
          }`}
        >
          {isUploadingBg ? (
            <div className="py-2 flex flex-col items-center space-y-2">
              <Loader2 className="w-6 h-6 text-brand-light animate-spin" />
              <span className="text-xs text-slate-300 font-medium">Validating & uploading...</span>
            </div>
          ) : (
            <div className="space-y-1.5 flex flex-col items-center">
              <div className="p-2 rounded-cf-sm bg-brand-primary/10 text-brand-light border border-brand-primary/20">
                <CloudUpload sx={{ fontSize: 24 }} />
              </div>
              <span className="text-xs font-bold text-white block">
                {hasBackground ? 'Replace Background' : 'Upload Background'}
              </span>
              <span className="text-[10px] text-slate-500 block">PNG, JPEG, WebP (Max 10MB)</span>
            </div>
          )}
        </div>

        {hasBackground && bgWidth && bgHeight && (
          <div className="flex items-center justify-between p-2 rounded-cf-sm bg-surface-elevated/60 border border-surface-border text-xs">
            <div className="flex items-center space-x-1.5 text-slate-300 font-mono text-[11px]">
              <AspectRatio sx={{ fontSize: 14 }} className="text-cyan-400" />
              <span>
                {bgWidth} × {bgHeight}px
              </span>
            </div>
            <CFBadge variant="success" size="sm">
              Active
            </CFBadge>
          </div>
        )}
      </div>

      <div className="border-t border-surface-border" />

      {/* 2. Dynamic Field Palette */}
      <div className="space-y-2.5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Dynamic Placeholders
          </span>
          <p className="text-[11px] text-slate-500">Click to insert on canvas</p>
        </div>

        <div className="flex flex-col gap-1.5">
          {PALETTE_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => onAddField(item.key)}
              className="flex items-center space-x-3 p-2.5 rounded-cf-md bg-surface-card/80 hover:bg-surface-elevated border border-surface-border hover:border-brand-light/30 transition-all duration-150 text-left group cursor-pointer shadow-sm"
            >
              <div
                style={{ color: item.color }}
                className="p-1.5 rounded-cf-sm bg-white/5 border border-white/5 flex-shrink-0 group-hover:scale-110 transition-transform"
              >
                {item.icon}
              </div>
              <div className="truncate">
                <span className="text-xs font-semibold text-white block truncate">{item.label}</span>
                <span className="text-[10px] text-slate-500 font-mono block truncate">
                  {item.placeholder}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-surface-border" />

      {/* 3. Placed Elements / Layers */}
      <div className="space-y-2 flex-grow flex flex-col">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Canvas Layers ({fields.length})
          </span>
          <LayersOutlined sx={{ fontSize: 16 }} className="text-slate-500" />
        </div>

        {fields.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-2">No fields placed on canvas yet.</p>
        ) : (
          <div className="space-y-1.5 overflow-y-auto max-h-60 pr-0.5">
            {fields.map((field, idx) => {
              const isSelected = field.id === selectedFieldId;
              const paletteItem = PALETTE_ITEMS.find((p) => p.key === field.field_key);

              return (
                <div
                  key={field.id || idx}
                  onClick={() => field.id && onSelectField(field.id)}
                  className={`flex items-center justify-between p-2 rounded-cf-sm border transition-colors cursor-pointer text-xs ${
                    isSelected
                      ? 'bg-brand-primary/20 border-brand-primary text-white shadow-sm'
                      : 'bg-surface-card/60 border-surface-border text-slate-300 hover:bg-surface-elevated/50'
                  }`}
                >
                  <div className="flex items-center space-x-2 truncate pr-2">
                    <span style={{ color: paletteItem?.color || '#94A3B8' }} className="flex-shrink-0">
                      {paletteItem?.icon || <TextFieldsOutlined sx={{ fontSize: 16 }} />}
                    </span>
                    <div className="truncate">
                      <span className="font-semibold block truncate">
                        {field.label || paletteItem?.label || field.field_key}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        x: {Math.round(field.x)}, y: {Math.round(field.y)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (field.id) onDeleteField(field.id);
                    }}
                    title="Delete Layer"
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors flex-shrink-0 cursor-pointer"
                  >
                    <DeleteOutline sx={{ fontSize: 16 }} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
