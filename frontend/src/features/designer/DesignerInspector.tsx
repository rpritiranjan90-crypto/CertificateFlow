import React from 'react';
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Slider,
  ToggleButton,
  ToggleButtonGroup,
  Button,
  Divider,
  Grid,
} from '@mui/material';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatAlignLeftIcon from '@mui/icons-material/FormatAlignLeft';
import FormatAlignCenterIcon from '@mui/icons-material/FormatAlignCenter';
import FormatAlignRightIcon from '@mui/icons-material/FormatAlignRight';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TuneIcon from '@mui/icons-material/Tune';
import LayersClearIcon from '@mui/icons-material/LayersClear';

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
  '#3B82F6',
  '#059669',
  '#D97706',
  '#DC2626',
  '#7C3AED',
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
      <Box
        sx={{
          width: 320,
          bgcolor: '#0F172A',
          borderLeft: '1px solid #1E293B',
          height: 'calc(100vh - 64px)',
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          color: '#64748B',
          flexShrink: 0,
        }}
      >
        <LayersClearIcon sx={{ fontSize: 44, mb: 2, color: '#334155' }} />
        <Typography variant="subtitle2" fontWeight={700} color="#94A3B8" gutterBottom>
          No Field Selected
        </Typography>
        <Typography variant="caption" maxWidth={220}>
          Click any dynamic field on the canvas or layer list to customize its font, size, color, and coordinates.
        </Typography>
      </Box>
    );
  }

  const typo = selectedField.typography || {};
  const isBold = typo.font_weight === 'bold' || typo.font_weight === '700' || typo.font_weight === '800';
  const isItalic = typo.font_style === 'italic';

  return (
    <Box
      sx={{
        width: 320,
        bgcolor: '#0F172A',
        borderLeft: '1px solid #1E293B',
        height: 'calc(100vh - 64px)',
        overflowY: 'auto',
        p: 2.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Box display="flex" alignItems="center" gap={1}>
          <TuneIcon sx={{ fontSize: 18, color: '#6366F1' }} />
          <Typography variant="subtitle2" fontWeight={700} color="white">
            Field Properties
          </Typography>
        </Box>
        <Typography variant="caption" color="#6366F1" fontWeight={600}>
          {selectedField.field_key}
        </Typography>
      </Box>

      {/* 1. Label & Sample Text */}
      <Box display="flex" flexDirection="column" gap={1.5}>
        <TextField
          label="Label / Name"
          size="small"
          value={selectedField.label || ''}
          onChange={(e) => onUpdateField({ label: e.target.value })}
          sx={{
            '& .MuiOutlinedInput-root': { color: 'white', bgcolor: '#131C2E', '& fieldset': { borderColor: '#334155' } },
            '& .MuiInputLabel-root': { color: '#94A3B8' },
          }}
        />

        <TextField
          label="Sample / Default Text"
          size="small"
          value={selectedField.default_text || ''}
          onChange={(e) => onUpdateField({ default_text: e.target.value })}
          placeholder={`{{${selectedField.field_key}}}`}
          sx={{
            '& .MuiOutlinedInput-root': { color: 'white', bgcolor: '#131C2E', '& fieldset': { borderColor: '#334155' } },
            '& .MuiInputLabel-root': { color: '#94A3B8' },
          }}
        />
      </Box>

      <Divider sx={{ borderColor: '#1E293B' }} />

      {/* 2. Typography Settings */}
      <Box display="flex" flexDirection="column" gap={2}>
        <Typography variant="overline" color="#64748B" fontWeight={700} letterSpacing="0.08em">
          Typography
        </Typography>

        {/* Font Family */}
        <FormControl fullWidth size="small">
          <InputLabel sx={{ color: '#94A3B8' }}>Font Family</InputLabel>
          <Select
            value={typo.font_family || 'Inter'}
            label="Font Family"
            onChange={(e) => onUpdateTypography({ font_family: e.target.value })}
            sx={{
              color: 'white',
              bgcolor: '#131C2E',
              '& fieldset': { borderColor: '#334155' },
              '& .MuiSvgIcon-root': { color: '#94A3B8' },
            }}
          >
            {FONT_FAMILIES.map((f) => (
              <MenuItem key={f.value} value={f.value} sx={{ fontFamily: f.value }}>
                {f.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Font Size Slider & Number */}
        <Box>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
            <Typography variant="caption" color="#94A3B8">
              Font Size: <strong style={{ color: 'white' }}>{typo.font_size || 24}px</strong>
            </Typography>
          </Box>
          <Slider
            value={typo.font_size || 24}
            min={10}
            max={120}
            onChange={(_, val) => onUpdateTypography({ font_size: val as number })}
            sx={{
              color: '#6366F1',
              '& .MuiSlider-thumb': { bgcolor: 'white' },
              '& .MuiSlider-rail': { bgcolor: '#334155' },
            }}
          />
        </Box>

        {/* Style Toggles & Alignment */}
        <Grid container spacing={1}>
          <Grid item xs={6}>
            <ToggleButtonGroup size="small" fullWidth>
              <ToggleButton
                value="bold"
                selected={isBold}
                onChange={() => onUpdateTypography({ font_weight: isBold ? 'normal' : 'bold' })}
                sx={{
                  color: isBold ? '#6366F1' : '#94A3B8',
                  bgcolor: isBold ? 'rgba(99, 102, 241, 0.15)' : '#131C2E',
                  borderColor: '#334155',
                  '&.Mui-selected': { bgcolor: 'rgba(99, 102, 241, 0.2)', color: '#818CF8' },
                }}
              >
                <FormatBoldIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton
                value="italic"
                selected={isItalic}
                onChange={() => onUpdateTypography({ font_style: isItalic ? 'normal' : 'italic' })}
                sx={{
                  color: isItalic ? '#6366F1' : '#94A3B8',
                  bgcolor: isItalic ? 'rgba(99, 102, 241, 0.15)' : '#131C2E',
                  borderColor: '#334155',
                  '&.Mui-selected': { bgcolor: 'rgba(99, 102, 241, 0.2)', color: '#818CF8' },
                }}
              >
                <FormatItalicIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Grid>

          <Grid item xs={6}>
            <ToggleButtonGroup
              value={typo.alignment || 'left'}
              exclusive
              onChange={(_, val) => val && onUpdateTypography({ alignment: val })}
              size="small"
              fullWidth
            >
              <ToggleButton
                value="left"
                sx={{
                  color: '#94A3B8',
                  bgcolor: '#131C2E',
                  borderColor: '#334155',
                  '&.Mui-selected': { bgcolor: 'rgba(99, 102, 241, 0.2)', color: '#818CF8' },
                }}
              >
                <FormatAlignLeftIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton
                value="center"
                sx={{
                  color: '#94A3B8',
                  bgcolor: '#131C2E',
                  borderColor: '#334155',
                  '&.Mui-selected': { bgcolor: 'rgba(99, 102, 241, 0.2)', color: '#818CF8' },
                }}
              >
                <FormatAlignCenterIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton
                value="right"
                sx={{
                  color: '#94A3B8',
                  bgcolor: '#131C2E',
                  borderColor: '#334155',
                  '&.Mui-selected': { bgcolor: 'rgba(99, 102, 241, 0.2)', color: '#818CF8' },
                }}
              >
                <FormatAlignRightIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Grid>
        </Grid>

        {/* Color Palette */}
        <Box>
          <Typography variant="caption" color="#94A3B8" display="block" mb={1}>
            Text Color
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={0.8} mb={1}>
            {PRESET_COLORS.map((c) => (
              <Box
                key={c}
                onClick={() => onUpdateTypography({ color: c })}
                sx={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  bgcolor: c,
                  border: typo.color === c ? '2px solid #6366F1' : '1px solid #475569',
                  cursor: 'pointer',
                  boxShadow: typo.color === c ? '0 0 0 2px rgba(99, 102, 241, 0.4)' : 'none',
                  transition: 'transform 0.1s',
                  '&:hover': { transform: 'scale(1.15)' },
                }}
              />
            ))}
          </Box>

          <Box display="flex" alignItems="center" gap={1}>
            <input
              type="color"
              value={typo.color || '#000000'}
              onChange={(e) => onUpdateTypography({ color: e.target.value })}
              style={{
                width: 32,
                height: 32,
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                background: 'transparent',
              }}
            />
            <TextField
              size="small"
              value={typo.color || '#000000'}
              onChange={(e) => onUpdateTypography({ color: e.target.value })}
              sx={{
                flexGrow: 1,
                '& .MuiOutlinedInput-root': { color: 'white', bgcolor: '#131C2E', '& fieldset': { borderColor: '#334155' } },
              }}
            />
          </Box>
        </Box>
      </Box>

      <Divider sx={{ borderColor: '#1E293B' }} />

      {/* 3. Coordinates & Layout */}
      <Box>
        <Typography variant="overline" color="#64748B" fontWeight={700} letterSpacing="0.08em">
          Position & Coordinates
        </Typography>
        <Grid container spacing={1.5} mt={0.5}>
          <Grid item xs={6}>
            <TextField
              label="X Position (px)"
              type="number"
              size="small"
              value={Math.round(selectedField.x)}
              onChange={(e) => onUpdateField({ x: Number(e.target.value) })}
              sx={{
                '& .MuiOutlinedInput-root': { color: 'white', bgcolor: '#131C2E', '& fieldset': { borderColor: '#334155' } },
                '& .MuiInputLabel-root': { color: '#94A3B8' },
              }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="Y Position (px)"
              type="number"
              size="small"
              value={Math.round(selectedField.y)}
              onChange={(e) => onUpdateField({ y: Number(e.target.value) })}
              sx={{
                '& .MuiOutlinedInput-root': { color: 'white', bgcolor: '#131C2E', '& fieldset': { borderColor: '#334155' } },
                '& .MuiInputLabel-root': { color: '#94A3B8' },
              }}
            />
          </Grid>
        </Grid>
      </Box>

      <Divider sx={{ borderColor: '#1E293B' }} />

      {/* 4. Delete Field Action */}
      {selectedField.id && (
        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteOutlineIcon />}
          onClick={() => onDeleteField(selectedField.id!)}
          sx={{
            borderColor: 'rgba(239, 68, 68, 0.4)',
            color: '#EF4444',
            textTransform: 'none',
            fontWeight: 600,
            '&:hover': { borderColor: '#EF4444', bgcolor: 'rgba(239, 68, 68, 0.1)' },
          }}
        >
          Remove Field
        </Button>
      )}
    </Box>
  );
};
