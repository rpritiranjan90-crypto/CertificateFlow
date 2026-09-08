import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Alert,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormLabel,
  Stack,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import LayersIcon from '@mui/icons-material/Layers';
import StorageIcon from '@mui/icons-material/Storage';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

import { Template } from '../../types/template';
import { Dataset } from '../../types/dataset';
import { CertificateFormat } from '../../types/certificate';
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';

interface GenerationDialogProps {
  open: boolean;
  templates: Template[];
  datasets: Dataset[];
  onClose: () => void;
  onSubmit: (templateId: string, datasetId: string, format: CertificateFormat) => Promise<void>;
}

export const GenerationDialog: React.FC<GenerationDialogProps> = ({
  open,
  templates,
  datasets,
  onClose,
  onSubmit,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [outputFormat, setOutputFormat] = useState<CertificateFormat>('pdf');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedDataset = datasets.find((d) => d.id === selectedDatasetId);

  const isDatasetValidated = Boolean(
    selectedDataset && (selectedDataset.status === 'validated' || selectedDataset.validation_summary)
  );
  const validRowsCount = selectedDataset?.validation_summary?.valid_rows ?? (selectedDataset?.status === 'validated' ? selectedDataset.row_count : 0);
  const errorRowsCount = selectedDataset?.validation_summary?.error_rows ?? 0;

  const canGenerate = Boolean(
    selectedTemplateId &&
    selectedDatasetId &&
    isDatasetValidated &&
    validRowsCount > 0 &&
    !isSubmitting
  );

  const handleClose = () => {
    if (isSubmitting) return;
    setError(null);
    onClose();
  };

  const handleGenerate = async () => {
    if (!canGenerate) return;
    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit(selectedTemplateId, selectedDatasetId, outputFormat);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to start certificate generation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#10131A',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12) 0%, transparent 70%)',
          color: 'white',
          borderRadius: '18px',
          border: '1px solid var(--cf-border)',
          boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.8)',
          p: 1,
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 700, fontSize: '1.35rem', pb: 1, pt: 2, px: 3 }}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <Box
            sx={{
              p: 1.2,
              bgcolor: 'rgba(99, 102, 241, 0.15)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              borderRadius: '12px',
              color: 'var(--cf-accent-primary)',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <AutoAwesomeIcon />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700} color="white">
              Generate Certificates
            </Typography>
            <Typography variant="body2" color="var(--cf-text-muted)">
              Combine a template design with a validated recipient dataset
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, px: 3, pt: 2 }}>
        {error && (
          <Alert severity="error" sx={{ bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '10px' }}>
            {error}
          </Alert>
        )}

        {/* 1. Template Selector */}
        <FormControl fullWidth size="small">
          <InputLabel sx={{ color: 'var(--cf-text-muted)' }}>Select Template</InputLabel>
          <Select
            value={selectedTemplateId}
            label="Select Template"
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            sx={{
              color: 'white',
              bgcolor: 'rgba(8, 9, 13, 0.6)',
              borderRadius: '10px',
              '& fieldset': { borderColor: 'var(--cf-border)' },
              '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
              '& .MuiSvgIcon-root': { color: 'var(--cf-text-muted)' },
            }}
          >
            {templates.map((tmpl) => (
              <MenuItem key={tmpl.id} value={tmpl.id}>
                <Box display="flex" alignItems="center" gap={1}>
                  <LayersIcon fontSize="small" sx={{ color: 'var(--cf-accent-primary)' }} />
                  <span>{tmpl.name}</span>
                </Box>
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* 2. Dataset Selector */}
        <FormControl fullWidth size="small">
          <InputLabel sx={{ color: 'var(--cf-text-muted)' }}>Select Recipient Dataset</InputLabel>
          <Select
            value={selectedDatasetId}
            label="Select Recipient Dataset"
            onChange={(e) => setSelectedDatasetId(e.target.value)}
            sx={{
              color: 'white',
              bgcolor: 'rgba(8, 9, 13, 0.6)',
              borderRadius: '10px',
              '& fieldset': { borderColor: 'var(--cf-border)' },
              '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
              '& .MuiSvgIcon-root': { color: 'var(--cf-text-muted)' },
            }}
          >
            {datasets.map((ds) => (
              <MenuItem key={ds.id} value={ds.id}>
                <Box display="flex" alignItems="center" justifyContent="space-between" width="100%" pr={1}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <StorageIcon fontSize="small" sx={{ color: '#38BDF8' }} />
                    <span>{ds.name}</span>
                  </Box>
                  <CFBadge
                    variant={ds.status === 'validated' ? 'success' : 'warning'}
                    size="sm"
                    label={ds.status.toUpperCase()}
                  />
                </Box>
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Dataset Health Summary */}
        {selectedDataset && (
          <Box sx={{ p: 2, bgcolor: 'rgba(8, 9, 13, 0.7)', borderRadius: '12px', border: '1px solid var(--cf-border)' }}>
            <Typography variant="caption" color="var(--cf-text-muted)" display="block" fontWeight={600} mb={1}>
              Dataset: {selectedDataset.original_filename}
            </Typography>

            {!isDatasetValidated ? (
              <Alert severity="warning" sx={{ bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#FCD34D', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '10px' }}>
                This dataset has not been validated yet. Please validate it from the Datasets tab before generating certificates.
              </Alert>
            ) : (
              <Stack direction="row" spacing={3} alignItems="center">
                <Box display="flex" alignItems="center" gap={0.5}>
                  <CheckCircleOutlineIcon sx={{ color: '#10B981', fontSize: 18 }} />
                  <Typography variant="body2" color="#10B981" fontWeight={700}>
                    {validRowsCount.toLocaleString()} Valid Recipients
                  </Typography>
                </Box>

                {errorRowsCount > 0 && (
                  <Box display="flex" alignItems="center" gap={0.5}>
                    <ErrorOutlineIcon sx={{ color: '#EF4444', fontSize: 18 }} />
                    <Typography variant="body2" color="#EF4444" fontWeight={600}>
                      {errorRowsCount.toLocaleString()} Skipped (Invalid)
                    </Typography>
                  </Box>
                )}
              </Stack>
            )}
          </Box>
        )}

        {/* 3. Output Format Selector */}
        <FormControl component="fieldset">
          <FormLabel component="legend" sx={{ color: 'var(--cf-text-muted)', fontSize: '0.85rem', fontWeight: 600, mb: 1 }}>
            Output Certificate Format
          </FormLabel>
          <RadioGroup
            row
            value={outputFormat}
            onChange={(e) => setOutputFormat(e.target.value as CertificateFormat)}
          >
            <FormControlLabel
              value="pdf"
              control={<Radio sx={{ color: 'var(--cf-accent-primary)', '&.Mui-checked': { color: 'var(--cf-accent-primary)' } }} />}
              label={
                <Box display="flex" alignItems="center" gap={0.5}>
                  <PictureAsPdfIcon fontSize="small" sx={{ color: '#EF4444' }} />
                  <Typography variant="body2" fontWeight={600}>
                    PDF Document (Vector-Ready)
                  </Typography>
                </Box>
              }
              sx={{ mr: 4 }}
            />
            <FormControlLabel
              value="png"
              control={<Radio sx={{ color: 'var(--cf-accent-primary)', '&.Mui-checked': { color: 'var(--cf-accent-primary)' } }} />}
              label={
                <Box display="flex" alignItems="center" gap={0.5}>
                  <ImageIcon fontSize="small" sx={{ color: '#38BDF8' }} />
                  <Typography variant="body2" fontWeight={600}>
                    PNG High-Res Image
                  </Typography>
                </Box>
              }
            />
          </RadioGroup>
        </FormControl>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1 }}>
        <CFButton variant="ghost" onClick={handleClose} disabled={isSubmitting}>
          Cancel
        </CFButton>
        <CFButton
          variant="primary"
          disabled={!canGenerate}
          onClick={handleGenerate}
          loading={isSubmitting}
          startIcon={<AutoAwesomeIcon />}
        >
          {isSubmitting ? 'Starting Engine...' : `Generate ${validRowsCount > 0 ? validRowsCount : ''} Certificates`}
        </CFButton>
      </DialogActions>
    </Dialog>
  );
};
