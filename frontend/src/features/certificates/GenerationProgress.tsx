import React from 'react';
import {
  Box,
  Typography,
  LinearProgress,
  Stack,
  Alert,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';

import { GenerationJob } from '../../types/certificate';
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';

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

  const getStatusBadge = () => {
    switch (job.status) {
      case 'completed':
        return <CFBadge variant="success" dot label="Generation Complete" />;
      case 'completed_with_errors':
        return <CFBadge variant="warning" dot label="Completed With Warnings" />;
      case 'failed':
        return <CFBadge variant="danger" dot label="Generation Failed" />;
      default:
        return <CFBadge variant="brand" pulse label="Rendering Certificates..." />;
    }
  };

  return (
    <Box
      sx={{
        p: 3,
        bgcolor: 'rgba(16, 19, 26, 0.8)',
        borderRadius: '14px',
        border: '1px solid var(--cf-border)',
        mb: 4,
        boxShadow: '0 8px 32px -6px rgba(0,0,0,0.6)',
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1.5}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          {getStatusBadge()}
          <Typography variant="body2" color="var(--cf-text-muted)">
            Batch ID: <span style={{ color: '#CBD5E1', fontFamily: 'monospace' }}>{job.id.slice(0, 8)}</span> • Format: <strong style={{ color: 'white' }}>{job.output_format.toUpperCase()}</strong>
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1.5}>
          {isFinished && job.success_count > 0 && (
            <CFButton
              variant="primary"
              size="sm"
              startIcon={<DownloadIcon />}
              onClick={onDownloadZip}
            >
              Download Batch ZIP
            </CFButton>
          )}

          {isFinished && (
            <CFButton
              variant="ghost"
              size="sm"
              onClick={onDismiss}
            >
              Dismiss
            </CFButton>
          )}
        </Stack>
      </Box>

      {/* Progress Bar */}
      <Box mb={1}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
          <Typography variant="caption" color="var(--cf-text-muted)">
            Progress: {typeof job?.progress === 'number' ? `${job.progress.toFixed(0)}%` : '0%'} ({(job?.success_count || 0) + (job?.failed_count || 0)} / {job?.total_count || 0} processed)
          </Typography>
          <Typography variant="caption" fontWeight={700} color="#34D399">
            {job?.success_count || 0} Successful {(job?.failed_count || 0) > 0 && `• ${job.failed_count} Failed`}
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={typeof job?.progress === 'number' ? job.progress : 0}
          sx={{
            height: 8,
            borderRadius: '4px',
            bgcolor: 'rgba(8, 9, 13, 0.8)',
            '& .MuiLinearProgress-bar': {
              background: job.failed_count > 0 && job.success_count === 0
                ? '#EF4444'
                : 'linear-gradient(90deg, var(--cf-accent-primary), var(--cf-accent-secondary))',
              borderRadius: '4px',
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
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '10px',
          }}
        >
          {job.error_summary.errors.length} certificate(s) could not be rendered (e.g. missing required field or overflow).
        </Alert>
      )}
    </Box>
  );
};
