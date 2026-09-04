import React, { useState } from 'react';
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
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';

interface CreateTemplateDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export const CreateTemplateDialog: React.FC<CreateTemplateDialogProps> = ({
  open,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) return;
    setName('');
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a template name.');
      return;
    }
    if (trimmed.length > 200) {
      setError('Template name cannot exceed 200 characters.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit(trimmed);
      setName('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create template.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{
        sx: {
          bgcolor: '#1E293B',
          backgroundImage: 'none',
          borderRadius: 3,
          border: '1px solid #334155',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)',
        },
      }}
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box
              sx={{
                p: 1,
                bgcolor: 'rgba(99, 102, 241, 0.1)',
                borderRadius: 2,
                color: '#6366F1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AddCircleOutlineIcon />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="white">
                New Certificate Template
              </Typography>
              <Typography variant="body2" color="#94A3B8">
                Create a canvas layout for your certificate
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

          <TextField
            autoFocus
            label="Template Name"
            placeholder="e.g., Workshop Completion Certificate"
            fullWidth
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            disabled={isSubmitting}
            sx={{
              mt: 1,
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
            disabled={isSubmitting || !name.trim()}
            sx={{
              bgcolor: '#6366F1',
              fontWeight: 600,
              textTransform: 'none',
              px: 3,
              '&:hover': { bgcolor: '#4F46E5' },
            }}
          >
            {isSubmitting ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Create Template'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
