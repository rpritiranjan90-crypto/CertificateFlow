import React, { useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Tooltip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  CircularProgress,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import QrCode2OutlinedIcon from '@mui/icons-material/QrCode2Outlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import TextFieldsOutlinedIcon from '@mui/icons-material/TextFieldsOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import AspectRatioIcon from '@mui/icons-material/AspectRatio';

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
    icon: <PersonOutlineIcon fontSize="small" />,
    color: '#818CF8',
  },
  {
    key: 'course_name',
    label: 'Course / Event Name',
    placeholder: '{{course_name}}',
    icon: <SchoolOutlinedIcon fontSize="small" />,
    color: '#38BDF8',
  },
  {
    key: 'date',
    label: 'Date of Issue',
    placeholder: '{{date}}',
    icon: <CalendarTodayOutlinedIcon fontSize="small" />,
    color: '#34D399',
  },
  {
    key: 'certificate_id',
    label: 'Certificate ID',
    placeholder: '{{certificate_id}}',
    icon: <QrCode2OutlinedIcon fontSize="small" />,
    color: '#FBBF24',
  },
  {
    key: 'organization_name',
    label: 'Organization Name',
    placeholder: '{{organization_name}}',
    icon: <BusinessOutlinedIcon fontSize="small" />,
    color: '#F472B6',
  },
  {
    key: 'custom_text',
    label: 'Custom Text',
    placeholder: '{{custom_text}}',
    icon: <TextFieldsOutlinedIcon fontSize="small" />,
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
    <Box
      sx={{
        width: 300,
        bgcolor: '#0F172A',
        borderRight: '1px solid #1E293B',
        height: 'calc(100vh - 64px)',
        overflowY: 'auto',
        p: 2.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        flexShrink: 0,
      }}
    >
      {/* 1. Background Image Section */}
      <Box>
        <Typography variant="overline" color="#64748B" fontWeight={700} letterSpacing="0.08em">
          Certificate Background
        </Typography>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        <Box
          onClick={() => !isUploadingBg && fileInputRef.current?.click()}
          sx={{
            mt: 1,
            p: 2,
            bgcolor: '#131C2E',
            borderRadius: 2,
            border: '2px dashed #334155',
            textAlign: 'center',
            cursor: isUploadingBg ? 'default' : 'pointer',
            transition: 'all 0.2s',
            '&:hover': {
              borderColor: '#6366F1',
              bgcolor: 'rgba(99, 102, 241, 0.05)',
            },
          }}
        >
          {isUploadingBg ? (
            <Box py={2}>
              <CircularProgress size={28} sx={{ color: '#6366F1', mb: 1 }} />
              <Typography variant="caption" display="block" color="#94A3B8">
                Validating & uploading...
              </Typography>
            </Box>
          ) : (
            <>
              <CloudUploadIcon sx={{ fontSize: 32, color: '#6366F1', mb: 1 }} />
              <Typography variant="body2" fontWeight={600} color="white">
                {hasBackground ? 'Replace Background' : 'Upload Background'}
              </Typography>
              <Typography variant="caption" color="#64748B" display="block" mt={0.5}>
                PNG, JPEG, WebP (Max 10MB)
              </Typography>
            </>
          )}
        </Box>

        {hasBackground && bgWidth && bgHeight && (
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            mt={1.5}
            p={1}
            bgcolor="#1E293B"
            borderRadius={1.5}
          >
            <Box display="flex" alignItems="center" gap={0.5} color="#94A3B8">
              <AspectRatioIcon sx={{ fontSize: 16, color: '#38BDF8' }} />
              <Typography variant="caption">
                {bgWidth} × {bgHeight} px
              </Typography>
            </Box>
            <Chip
              label="Active"
              size="small"
              sx={{
                bgcolor: 'rgba(16, 185, 129, 0.15)',
                color: '#34D399',
                fontSize: '0.65rem',
                fontWeight: 700,
                height: 18,
              }}
            />
          </Box>
        )}
      </Box>

      <Divider sx={{ borderColor: '#1E293B' }} />

      {/* 2. Dynamic Field Palette */}
      <Box>
        <Typography variant="overline" color="#64748B" fontWeight={700} letterSpacing="0.08em">
          Dynamic Fields
        </Typography>
        <Typography variant="caption" color="#94A3B8" display="block" mb={1.5}>
          Click any field to add it to the canvas
        </Typography>

        <Box display="flex" flexDirection="column" gap={1}>
          {PALETTE_ITEMS.map((item) => (
            <Button
              key={item.key}
              variant="outlined"
              startIcon={<Box sx={{ color: item.color, display: 'flex' }}>{item.icon}</Box>}
              onClick={() => onAddField(item.key)}
              sx={{
                justifyContent: 'flex-start',
                bgcolor: '#131C2E',
                borderColor: '#1E293B',
                color: '#E2E8F0',
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.85rem',
                py: 1,
                px: 1.5,
                borderRadius: 2,
                transition: 'all 0.15s',
                '&:hover': {
                  bgcolor: '#1E293B',
                  borderColor: item.color,
                  transform: 'translateX(3px)',
                },
              }}
            >
              <Box display="flex" flexDirection="column" alignItems="flex-start" sx={{ ml: 0.5 }}>
                <Typography variant="body2" fontWeight={600} color="white">
                  {item.label}
                </Typography>
                <Typography variant="caption" color="#64748B" sx={{ fontSize: '0.7rem' }}>
                  {item.placeholder}
                </Typography>
              </Box>
            </Button>
          ))}
        </Box>
      </Box>

      <Divider sx={{ borderColor: '#1E293B' }} />

      {/* 3. Placed Elements / Layers */}
      <Box sx={{ flexGrow: 1 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
          <Typography variant="overline" color="#64748B" fontWeight={700} letterSpacing="0.08em">
            Canvas Layers ({fields.length})
          </Typography>
          <LayersOutlinedIcon sx={{ fontSize: 16, color: '#64748B' }} />
        </Box>

        {fields.length === 0 ? (
          <Typography variant="caption" color="#475569" display="block" sx={{ fontStyle: 'italic', py: 1 }}>
            No fields placed on canvas yet.
          </Typography>
        ) : (
          <List dense sx={{ p: 0 }}>
            {fields.map((field, idx) => {
              const isSelected = field.id === selectedFieldId;
              const paletteItem = PALETTE_ITEMS.find((p) => p.key === field.field_key);

              return (
                <ListItem
                  key={field.id || idx}
                  onClick={() => field.id && onSelectField(field.id)}
                  sx={{
                    bgcolor: isSelected ? 'rgba(99, 102, 241, 0.15)' : '#131C2E',
                    border: `1px solid ${isSelected ? '#6366F1' : '#1E293B'}`,
                    borderRadius: 1.5,
                    mb: 0.75,
                    cursor: 'pointer',
                    '&:hover': {
                      bgcolor: isSelected ? 'rgba(99, 102, 241, 0.2)' : '#1E293B',
                    },
                  }}
                >
                  <Box sx={{ color: paletteItem?.color || '#94A3B8', mr: 1, display: 'flex' }}>
                    {paletteItem?.icon || <TextFieldsOutlinedIcon fontSize="small" />}
                  </Box>
                  <ListItemText
                    primary={field.label || paletteItem?.label || field.field_key}
                    primaryTypographyProps={{
                      fontSize: '0.8rem',
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? 'white' : '#CBD5E1',
                      noWrap: true,
                    }}
                    secondary={`x: ${Math.round(field.x)}, y: ${Math.round(field.y)}`}
                    secondaryTypographyProps={{ fontSize: '0.65rem', color: '#64748B' }}
                  />
                  <ListItemSecondaryAction>
                    <Tooltip title="Delete Field">
                      <IconButton
                        edge="end"
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (field.id) onDeleteField(field.id);
                        }}
                        sx={{ color: '#EF4444', '&:hover': { bgcolor: 'rgba(239,68,68,0.1)' } }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </ListItemSecondaryAction>
                </ListItem>
              );
            })}
          </List>
        )}
      </Box>
    </Box>
  );
};
