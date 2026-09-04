import React from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Tooltip,
  CircularProgress,
  ButtonGroup,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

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
    <Box
      sx={{
        height: 64,
        bgcolor: '#0F172A',
        borderBottom: '1px solid #1E293B',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 3,
        zIndex: 10,
      }}
    >
      {/* Left: Back & Template Info */}
      <Box display="flex" alignItems="center" gap={2}>
        <Tooltip title="Back to Templates">
          <IconButton
            onClick={onBack}
            sx={{
              color: '#94A3B8',
              border: '1px solid #334155',
              '&:hover': { color: 'white', bgcolor: '#1E293B' },
            }}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        <Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="subtitle1" fontWeight={700} color="white" noWrap>
              {templateName}
            </Typography>
            {isDirty ? (
              <Chip
                label="Unsaved Changes"
                size="small"
                sx={{
                  bgcolor: 'rgba(245, 158, 11, 0.15)',
                  color: '#FBBF24',
                  border: '1px solid #D97706',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  height: 20,
                }}
              />
            ) : (
              <Chip
                icon={<CheckCircleOutlineIcon sx={{ fontSize: '12px !important', color: '#34D399 !important' }} />}
                label="Saved"
                size="small"
                sx={{
                  bgcolor: 'rgba(16, 185, 129, 0.15)',
                  color: '#34D399',
                  border: '1px solid #059669',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  height: 20,
                }}
              />
            )}
          </Box>
          <Typography variant="caption" color="#64748B">
            Project: {projectName}
          </Typography>
        </Box>
      </Box>

      {/* Center: Canvas Zoom Controls */}
      <Box display="flex" alignItems="center" gap={1}>
        <ButtonGroup
          size="small"
          sx={{
            bgcolor: '#1E293B',
            borderRadius: 2,
            border: '1px solid #334155',
            '& .MuiButton-root': {
              color: '#94A3B8',
              borderColor: '#334155',
              '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.05)' },
            },
          }}
        >
          <Tooltip title="Zoom Out">
            <IconButton size="small" onClick={onZoomOut} sx={{ color: '#94A3B8', px: 1 }}>
              <ZoomOutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button disabled sx={{ color: 'white !important', fontWeight: 600, minWidth: 60, fontSize: '0.75rem' }}>
            {Math.round(zoom * 100)}%
          </Button>
          <Tooltip title="Zoom In">
            <IconButton size="small" onClick={onZoomIn} sx={{ color: '#94A3B8', px: 1 }}>
              <ZoomInIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Fit / Reset Zoom">
            <IconButton size="small" onClick={onZoomReset} sx={{ color: '#94A3B8', px: 1 }}>
              <RestartAltIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </ButtonGroup>
      </Box>

      {/* Right: Actions */}
      <Box display="flex" alignItems="center" gap={1.5}>
        <Button
          variant="outlined"
          startIcon={<VisibilityIcon />}
          onClick={onPreview}
          sx={{
            color: '#94A3B8',
            borderColor: '#334155',
            textTransform: 'none',
            fontWeight: 600,
            '&:hover': { color: 'white', borderColor: '#6366F1', bgcolor: 'rgba(99, 102, 241, 0.1)' },
          }}
        >
          Live Preview
        </Button>

        <Button
          variant="contained"
          startIcon={isSaving ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <SaveIcon />}
          onClick={onSave}
          disabled={isSaving}
          sx={{
            bgcolor: isDirty ? '#6366F1' : '#4F46E5',
            fontWeight: 600,
            textTransform: 'none',
            px: 2.5,
            boxShadow: isDirty ? '0 4px 14px 0 rgba(99, 102, 241, 0.39)' : 'none',
            '&:hover': { bgcolor: '#4338CA' },
          }}
        >
          {isSaving ? 'Saving...' : 'Save Template'}
        </Button>
      </Box>
    </Box>
  );
};
