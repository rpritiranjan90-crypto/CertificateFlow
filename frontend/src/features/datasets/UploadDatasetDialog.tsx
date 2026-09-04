import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  CircularProgress,
  Alert,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import TableChartIcon from '@mui/icons-material/TableChart';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import { Template } from '../../types/template';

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
          bgcolor: '#1E293B',
          backgroundImage: 'none',
          borderRadius: 3,
          border: '1px solid #334155',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
        },
      }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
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
              <TableChartIcon />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="white">
                Upload Recipient Spreadsheet
              </Typography>
              <Typography variant="body2" color="#94A3B8">
                Import CSV or Excel (.xlsx) file containing recipient records
              </Typography>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 3, py: 2 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5' }}>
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
              p: 3,
              bgcolor: '#0F172A',
              borderRadius: 2,
              border: '2px dashed #334155',
              textAlign: 'center',
              cursor: isSubmitting ? 'default' : 'pointer',
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: '#6366F1',
                bgcolor: 'rgba(99, 102, 241, 0.05)',
              },
            }}
          >
            {selectedFile ? (
              <Box display="flex" alignItems="center" justifyContent="center" gap={1.5}>
                <InsertDriveFileOutlinedIcon sx={{ fontSize: 36, color: '#38BDF8' }} />
                <Box textAlign="left">
                  <Typography variant="body2" fontWeight={600} color="white">
                    {selectedFile.name}
                  </Typography>
                  <Typography variant="caption" color="#94A3B8">
                    {(selectedFile.size / 1024).toFixed(1)} KB • Click to change file
                  </Typography>
                </Box>
              </Box>
            ) : (
              <>
                <CloudUploadIcon sx={{ fontSize: 36, color: '#6366F1', mb: 1 }} />
                <Typography variant="body2" fontWeight={600} color="white">
                  Click to browse or drop spreadsheet here
                </Typography>
                <Typography variant="caption" color="#64748B" display="block" mt={0.5}>
                  Supports .csv and .xlsx (Max 10MB)
                </Typography>
              </>
            )}
          </Box>

          {/* Dataset Name */}
          <TextField
            label="Dataset Title"
            placeholder="e.g., Python Workshop Spring 2026 Batch"
            fullWidth
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            disabled={isSubmitting}
            sx={{
              mt: 2.5,
              '& .MuiOutlinedInput-root': {
                color: 'white',
                bgcolor: '#0F172A',
                '& fieldset': { borderColor: '#334155' },
                '&:hover fieldset': { borderColor: '#6366F1' },
                '&.Mui-focused fieldset': { borderColor: '#6366F1' },
              },
              '& .MuiInputLabel-root': { color: '#94A3B8' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#6366F1' },
            }}
          />

          {/* Optional Template Association */}
          {templates.length > 0 && (
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel sx={{ color: '#94A3B8' }}>Link Certificate Template (Optional)</InputLabel>
              <Select
                value={selectedTemplateId}
                label="Link Certificate Template (Optional)"
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                disabled={isSubmitting}
                sx={{
                  color: 'white',
                  bgcolor: '#0F172A',
                  '& fieldset': { borderColor: '#334155' },
                  '& .MuiSvgIcon-root': { color: '#94A3B8' },
                }}
              >
                <MenuItem value="">
                  <em>None (Map later)</em>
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

        <DialogActions sx={{ px: 3, pb: 3, pt: 1, justifyContent: 'flex-end', gap: 1 }}>
          <Button
            onClick={handleClose}
            disabled={isSubmitting}
            sx={{ color: '#94A3B8', '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.05)' } }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSubmitting || !selectedFile}
            sx={{
              bgcolor: '#6366F1',
              fontWeight: 600,
              textTransform: 'none',
              px: 3,
              '&:hover': { bgcolor: '#4F46E5' },
            }}
          >
            {isSubmitting ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Upload & Process'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
