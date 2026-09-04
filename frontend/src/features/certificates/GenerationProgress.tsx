import React from 'react';
import {
  Box,
  Typography,
  LinearProgress,
  Button,
  Chip,
  Stack,
  Alert,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

import { GenerationJob } from '../../types/certificate';

interface GenerationProgressProps {
  job: GenerationJob;
  onDownloadZip: () => void;
  onDismiss: () => void;
}

export const GenerationProgress: React.FC<GenerationProgressProps> = ({
  job,
  onDownloadZip,
  onDismiss,
}) => {
  const isFinished = job.status === 'completed' || job.status === 'completed_with_errors' || job.status === 'failed';

  const getStatusDisplay = () => {
    switch (job.status) {
      case 'completed':
        return {
          label: 'GENERATION COMPLETE',
          color: '#10B981',
          bg: 'rgba(16, 185, 129, 0.15)',
          border: '#059669',
          icon: <CheckCircleIcon sx={{ fontSize: 18 }} />,
        };
      case 'completed_with_errors':
        return {
          label: 'COMPLETED WITH WARNINGS',
          color: '#FBBF24',
          bg: 'rgba(245, 158, 11, 0.15)',
          border: '#D97706',
          icon: <WarningAmberIcon sx={{ fontSize: 18 }} />,
        };
      case 'failed':
        return {
          label: 'GENERATION FAILED',
          color: '#F87171',
          bg: 'rgba(239, 68, 68, 0.15)',
          border: '#DC2626',
          icon: <ErrorOutlineIcon sx={{ fontSize: 18 }} />,
        };
      default:
        return {
          label: 'GENERATING...',
          color: '#60A5FA',
          bg: 'rgba(59, 130, 246, 0.15)',
          border: '#2563EB',
          icon: null,
        };
    }
  };

  const statusStyle = getStatusDisplay();

  return (
    <Box
      sx={{
        p: 3,
        bgcolor: '#131C2E',
        borderRadius: 3,
        border: `1px solid ${statusStyle.border}`,
        mb: 4,
        boxShadow: '0 8px 24px -6px rgba(0,0,0,0.5)',
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Chip
            icon={statusStyle.icon || undefined}
            label={statusStyle.label}
            size="small"
            sx={{
              bgcolor: statusStyle.bg,
              color: statusStyle.color,
              border: `1px solid ${statusStyle.border}`,
              fontWeight: 700,
              fontSize: '0.75rem',
            }}
          />
          <Typography variant="body2" color="#94A3B8">
            Batch ID: <span style={{ color: '#CBD5E1', fontFamily: 'monospace' }}>{job.id.slice(0, 8)}</span> • Format: <strong style={{ color: 'white' }}>{job.output_format.toUpperCase()}</strong>
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1.5}>
          {isFinished && job.success_count > 0 && (
            <Button
              variant="contained"
              size="small"
              startIcon={<DownloadIcon />}
              onClick={onDownloadZip}
              sx={{
                bgcolor: '#10B981',
                fontWeight: 600,
                textTransform: 'none',
                '&:hover': { bgcolor: '#059669' },
              }}
            >
              Download Batch ZIP
            </Button>
          )}

          {isFinished && (
            <Button
              variant="outlined"
              size="small"
              onClick={onDismiss}
              sx={{
                color: '#94A3B8',
                borderColor: '#334155',
                textTransform: 'none',
                '&:hover': { color: 'white', borderColor: '#64748B' },
              }}
            >
              Dismiss
            </Button>
          )}
        </Stack>
      </Box>

      {/* Progress Bar */}
      <Box mb={2}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
          <Typography variant="caption" color="#94A3B8">
            Progress: {job.progress.toFixed(0)}% ({job.success_count + job.failed_count} / {job.total_count} processed)
          </Typography>
          <Typography variant="caption" fontWeight={700} color={statusStyle.color}>
            {job.success_count} Successful • {job.failed_count} Failed
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={job.progress}
          sx={{
            height: 8,
            borderRadius: 4,
            bgcolor: '#0B0F19',
            '& .MuiLinearProgress-bar': {
              bgcolor: job.failed_count > 0 && job.success_count === 0 ? '#EF4444' : '#6366F1',
              borderRadius: 4,
            },
          }}
        />
      </Box>

      {/* Error Warnings if any */}
      {job.error_summary?.errors && job.error_summary.errors.length > 0 && (
        <Alert
          severity="warning"
          sx={{
            mt: 2,
            bgcolor: 'rgba(245, 158, 11, 0.1)',
            color: '#FCD34D',
            border: '1px solid #78350F',
          }}
        >
          {job.error_summary.errors.length} certificate(s) could not be rendered (e.g. missing required field or overflow).
        </Alert>
      )}
    </Box>
  );
};
