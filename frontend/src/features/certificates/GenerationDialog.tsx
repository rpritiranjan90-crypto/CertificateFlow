import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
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
  Chip,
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
          bgcolor: '#131C2E',
          color: 'white',
          borderRadius: 3,
          border: '1px solid #1E293B',
          p: 1,
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 700, fontSize: '1.35rem', pb: 1 }}>
        Generate Certificates
      </DialogTitle>

      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
        <Typography variant="body2" color="#94A3B8">
          Combine a certificate template design with a validated recipient dataset to render personalized certificates.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ bgcolor: 'rgba(239, 68, 68, 0.15)', color: '#FCA5A5', border: '1px solid #7F1D1D' }}>
            {error}
          </Alert>
        )}

        {/* 1. Template Selector */}
        <FormControl fullWidth size="small">
          <InputLabel sx={{ color: '#94A3B8' }}>Select Template</InputLabel>
          <Select
            value={selectedTemplateId}
            label="Select Template"
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            sx={{
              color: 'white',
              bgcolor: '#0B0F19',
              '& fieldset': { borderColor: '#334155' },
              '& .MuiSvgIcon-root': { color: '#94A3B8' },
            }}
          >
            {templates.map((tmpl) => (
              <MenuItem key={tmpl.id} value={tmpl.id}>
                <Box display="flex" alignItems="center" gap={1}>
                  <LayersIcon fontSize="small" sx={{ color: '#6366F1' }} />
                  <span>{tmpl.name}</span>
                </Box>
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* 2. Dataset Selector */}
        <FormControl fullWidth size="small">
          <InputLabel sx={{ color: '#94A3B8' }}>Select Recipient Dataset</InputLabel>
          <Select
            value={selectedDatasetId}
            label="Select Recipient Dataset"
            onChange={(e) => setSelectedDatasetId(e.target.value)}
            sx={{
              color: 'white',
              bgcolor: '#0B0F19',
              '& fieldset': { borderColor: '#334155' },
              '& .MuiSvgIcon-root': { color: '#94A3B8' },
            }}
          >
            {datasets.map((ds) => (
              <MenuItem key={ds.id} value={ds.id}>
                <Box display="flex" alignItems="center" justifyContent="space-between" width="100%" pr={1}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <StorageIcon fontSize="small" sx={{ color: '#38BDF8' }} />
                    <span>{ds.name}</span>
                  </Box>
                  <Chip
                    label={ds.status.toUpperCase()}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      bgcolor: ds.status === 'validated' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                      color: ds.status === 'validated' ? '#34D399' : '#FBBF24',
                    }}
                  />
                </Box>
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Dataset Health Summary */}
        {selectedDataset && (
          <Box sx={{ p: 2, bgcolor: '#0B0F19', borderRadius: 2, border: '1px solid #1E293B' }}>
            <Typography variant="caption" color="#94A3B8" display="block" fontWeight={600} mb={1}>
              Dataset Information: {selectedDataset.original_filename}
            </Typography>

            {!isDatasetValidated ? (
              <Alert severity="warning" sx={{ bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#FCD34D', border: '1px solid #78350F' }}>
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
          <FormLabel component="legend" sx={{ color: '#94A3B8', fontSize: '0.85rem', fontWeight: 600, mb: 1 }}>
            Output Certificate Format
          </FormLabel>
          <RadioGroup
            row
            value={outputFormat}
            onChange={(e) => setOutputFormat(e.target.value as CertificateFormat)}
          >
            <FormControlLabel
              value="pdf"
              control={<Radio sx={{ color: '#6366F1', '&.Mui-checked': { color: '#6366F1' } }} />}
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
              control={<Radio sx={{ color: '#6366F1', '&.Mui-checked': { color: '#6366F1' } }} />}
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

      <DialogActions sx={{ px: 3, pb: 3, pt: 2 }}>
        <Button onClick={handleClose} disabled={isSubmitting} sx={{ color: '#94A3B8' }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!canGenerate}
          onClick={handleGenerate}
          startIcon={isSubmitting ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <AutoAwesomeIcon />}
          sx={{
            bgcolor: '#6366F1',
            fontWeight: 600,
            textTransform: 'none',
            px: 3,
            py: 1,
            borderRadius: 2,
            boxShadow: '0 4px 14px 0 rgba(99, 102, 241, 0.39)',
            '&:hover': { bgcolor: '#4F46E5' },
            '&:disabled': { bgcolor: '#1E293B', color: '#475569' },
          }}
        >
          {isSubmitting ? 'Starting Engine...' : `Generate ${validRowsCount > 0 ? validRowsCount : ''} Certificates`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
