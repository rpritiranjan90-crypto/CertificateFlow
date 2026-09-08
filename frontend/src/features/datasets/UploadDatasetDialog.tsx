import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  Box,
  Alert,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import TableChartIcon from '@mui/icons-material/TableChart';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { Template } from '../../types/template';
import { CFButton } from '../../components/ui/CFButton';

interface UploadDatasetDialogProps {
  open: boolean;
  templates: Template[];
  onClose: () => void;
  onSubmit: (file: File, name?: string, templateId?: string) => Promise<void>;
}

export const UploadDatasetDialog: React.FC<UploadDatasetDialogProps> = ({
  open,
  templates,
  onClose,
  onSubmit,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [datasetName, setDatasetName] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    if (isSubmitting) return;
    setSelectedFile(null);
    setDatasetName('');
    setSelectedTemplateId('');
    setError(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext !== 'csv' && ext !== 'xlsx') {
        setError('Unsupported format. Please select a .csv or .xlsx file.');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('File size exceeds the 10MB limit.');
        return;
      }
      setSelectedFile(file);
      setError(null);
      if (!datasetName) {
        setDatasetName(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a spreadsheet file to upload.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit(
        selectedFile,
        datasetName.trim() || undefined,
        selectedTemplateId || undefined
      );
      handleClose();
    } catch (err: any) {
      setError(err.message || 'Failed to upload spreadsheet.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          bgcolor: '#10131A',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12) 0%, transparent 70%)',
          borderRadius: '18px',
          border: '1px solid var(--cf-border)',
          boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.8), 0 0 30px rgba(99, 102, 241, 0.15)',
        },
      }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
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
              <TableChartIcon />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="white">
                Upload Recipient Spreadsheet
              </Typography>
              <Typography variant="body2" color="var(--cf-text-muted)">
                Import CSV or Excel (.xlsx) file containing recipient records
              </Typography>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 2 }}>
          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 2.5,
                bgcolor: 'rgba(239, 68, 68, 0.1)',
                color: '#FCA5A5',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '10px',
              }}
            >
              {error}
            </Alert>
          )}

          {/* File Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <Box
            onClick={() => !isSubmitting && fileInputRef.current?.click()}
            sx={{
              p: 3.5,
              bgcolor: 'rgba(8, 9, 13, 0.6)',
              borderRadius: '14px',
              border: `2px dashed ${selectedFile ? 'var(--cf-accent-secondary)' : 'var(--cf-border)'}`,
              textAlign: 'center',
              cursor: isSubmitting ? 'default' : 'pointer',
              transition: 'all 0.25s ease',
              '&:hover': {
                borderColor: 'var(--cf-accent-primary)',
                bgcolor: 'rgba(99, 102, 241, 0.04)',
              },
            }}
          >
            {selectedFile ? (
              <Box display="flex" alignItems="center" justifyContent="center" gap={1.5}>
                <InsertDriveFileOutlinedIcon sx={{ fontSize: 38, color: '#38BDF8' }} />
                <Box textAlign="left">
                  <Typography variant="body2" fontWeight={600} color="white">
                    {selectedFile.name}
                  </Typography>
                  <Typography variant="caption" color="var(--cf-text-muted)">
                    {(selectedFile.size / 1024).toFixed(1)} KB • Click to choose different file
                  </Typography>
                </Box>
                <CheckCircleOutlineIcon sx={{ color: '#34D399', ml: 1 }} />
              </Box>
            ) : (
              <>
                <CloudUploadIcon sx={{ fontSize: 40, color: 'var(--cf-accent-primary)', mb: 1 }} />
                <Typography variant="body2" fontWeight={600} color="white">
                  Click to browse or drop spreadsheet here
                </Typography>
                <Typography variant="caption" color="var(--cf-text-muted)" display="block" mt={0.5}>
                  Supports .csv and .xlsx (Max 10MB)
                </Typography>
              </>
            )}
          </Box>

          {/* Dataset Name */}
          <TextField
            label="Dataset Title"
            placeholder="e.g., Spring 2026 Batch"
            fullWidth
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            margin="normal"
            disabled={isSubmitting}
            InputLabelProps={{ sx: { color: 'var(--cf-text-muted)' } }}
            sx={{
              mt: 2.5,
              '& .MuiOutlinedInput-root': {
                bgcolor: 'rgba(8, 9, 13, 0.6)',
                borderRadius: '10px',
                color: 'white',
                '& fieldset': { borderColor: 'var(--cf-border)' },
                '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
              },
            }}
          />

          {/* Optional Template Association */}
          {templates && templates.length > 0 && (
            <FormControl fullWidth margin="normal" size="medium" sx={{ mt: 2 }}>
              <InputLabel sx={{ color: 'var(--cf-text-muted)' }}>Link to Template (Optional)</InputLabel>
              <Select
                value={selectedTemplateId}
                label="Link to Template (Optional)"
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                disabled={isSubmitting}
                sx={{
                  color: 'white',
                  bgcolor: 'rgba(8, 9, 13, 0.6)',
                  borderRadius: '10px',
                  '& fieldset': { borderColor: 'var(--cf-border)' },
                  '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
                  '& .MuiSvgIcon-root': { color: 'var(--cf-text-muted)' },
                }}
              >
                <MenuItem value="">
                  <em style={{ color: 'var(--cf-text-muted)' }}>None (Configure Later)</em>
                </MenuItem>
                {templates.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.name} ({t.fields?.length || 0} fields)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
          <CFButton
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </CFButton>
          <CFButton
            type="submit"
            variant="primary"
            disabled={!selectedFile || isSubmitting}
            loading={isSubmitting}
            startIcon={<CloudUploadIcon />}
          >
            Upload & Ingest
          </CFButton>
        </DialogActions>
      </form>
    </Dialog>
  );
};
