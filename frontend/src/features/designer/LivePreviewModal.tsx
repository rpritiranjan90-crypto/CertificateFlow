import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { TemplateField } from '../../types/template';

interface LivePreviewModalProps {
  open: boolean;
  onClose: () => void;
  backgroundUrl: string | null;
  bgWidth: number;
  bgHeight: number;
  fields: TemplateField[];
  templateName: string;
}

const SAMPLE_VALUES: Record<string, string> = {
  recipient_name: 'Jane Eleanor Doe',
  course_name: 'Advanced Full Stack Web Development',
  date: 'September 4, 2026',
  certificate_id: 'CF-2026-89412',
  organization_name: 'CertificateFlow Global Academy',
  custom_text: 'For successfully completing all requirements with distinction.',
};

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  open,
  onClose,
  backgroundUrl,
  bgWidth,
  bgHeight,
  fields,
}) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#0F172A',
          backgroundImage: 'none',
          borderRadius: 3,
          border: '1px solid #334155',
          color: 'white',
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 3, pb: 1 }}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <Box
            sx={{
              p: 1,
              bgcolor: 'rgba(99, 102, 241, 0.15)',
              borderRadius: 2,
              color: '#6366F1',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <VisibilityIcon />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700} color="white">
              Live Certificate Preview
            </Typography>
            <Typography variant="body2" color="#94A3B8">
              Sample recipient values substituted to test typography and visual balance
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: '#94A3B8', '&:hover': { color: 'white' } }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3, display: 'flex', justifyContent: 'center', bgcolor: '#0B0F19' }}>
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 900,
            aspectRatio: `${bgWidth || 1200} / ${bgHeight || 800}`,
            bgcolor: backgroundUrl ? 'transparent' : '#FFFFFF',
            borderRadius: 2,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            border: '1px solid #334155',
          }}
        >
          {backgroundUrl && (
            <img
              src={backgroundUrl}
              alt="Certificate Background"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                position: 'absolute',
                top: 0,
                left: 0,
              }}
            />
          )}

          {/* Substituted Dynamic Text Fields */}
          {fields.map((f, idx) => {
            const sampleText = SAMPLE_VALUES[f.field_key] || f.default_text || f.label || f.field_key;
            const widthScale = 100 / (bgWidth || 1200);
            const heightScale = 100 / (bgHeight || 800);

            const leftPercent = f.x * widthScale;
            const topPercent = f.y * heightScale;

            return (
              <Box
                key={f.id || idx}
                sx={{
                  position: 'absolute',
                  left: `${leftPercent}%`,
                  top: `${topPercent}%`,
                  transform:
                    f.typography.alignment === 'center'
                      ? 'translate(-50%, -50%)'
                      : f.typography.alignment === 'right'
                      ? 'translate(-100%, -50%)'
                      : 'translate(0, -50%)',
                  fontFamily: `"${f.typography.font_family || 'Inter'}", sans-serif`,
                  fontSize: `clamp(10px, ${(f.typography.font_size || 24) * 0.75}px, ${(f.typography.font_size || 24)}px)`,
                  fontWeight: f.typography.font_weight || 'normal',
                  fontStyle: f.typography.font_style || 'normal',
                  color: f.typography.color || '#000000',
                  textAlign: f.typography.alignment || 'left',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  zIndex: f.z_index || idx,
                }}
              >
                {sampleText}
              </Box>
            );
          })}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, justifyContent: 'space-between', bgcolor: '#0F172A', borderTop: '1px solid #1E293B' }}>
        <Typography variant="caption" color="#64748B">
          Dimensions: {bgWidth || 1200} × {bgHeight || 800} px
        </Typography>
        <Button onClick={onClose} sx={{ color: '#94A3B8' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
