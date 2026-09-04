import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  CircularProgress,
  IconButton,
  Chip,
  Stack,
  Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';

import { Certificate } from '../../types/certificate';
import {
  fetchCertificateBlobUrl,
  downloadCertificateFile,
} from '../../services/certificateService';

interface CertificatePreviewProps {
  open: boolean;
  projectId: string;
  certificate: Certificate | null;
  onClose: () => void;
}

export const CertificatePreview: React.FC<CertificatePreviewProps> = ({
  open,
  projectId,
  certificate,
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !certificate || !projectId) {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
        setBlobUrl(null);
      }
      return;
    }

    let isMounted = true;
    const loadPreview = async () => {
      try {
        setLoading(true);
        setError(null);
        const url = await fetchCertificateBlobUrl(projectId, certificate.id);
        if (isMounted) {
          setBlobUrl(url);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load certificate preview.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPreview();

    return () => {
      isMounted = false;
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [open, certificate?.id, projectId]);

  if (!certificate) return null;

  const handleDownload = async () => {
    try {
      await downloadCertificateFile(
        projectId,
        certificate.id,
        `${certificate.certificate_id}.${certificate.output_format}`
      );
    } catch (err: any) {
      setError(err.message || 'Failed to download certificate.');
    }
  };

  const isPdf = certificate.output_format.toLowerCase() === 'pdf';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#0F172A',
          color: 'white',
          borderRadius: 3,
          border: '1px solid #1E293B',
          height: '85vh',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Header */}
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 2,
          borderBottom: '1px solid #1E293B',
        }}
      >
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="h6" fontWeight={700}>
              {certificate.recipient_name}
            </Typography>
            <Chip
              icon={isPdf ? <PictureAsPdfIcon fontSize="small" /> : <ImageIcon fontSize="small" />}
              label={certificate.output_format.toUpperCase()}
              size="small"
              sx={{
                height: 22,
                fontSize: '0.7rem',
                fontWeight: 700,
                bgcolor: isPdf ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                color: isPdf ? '#F87171' : '#38BDF8',
              }}
            />
          </Stack>
          <Typography variant="caption" color="#94A3B8">
            Certificate ID: <strong style={{ color: '#CBD5E1' }}>{certificate.certificate_id}</strong>
          </Typography>
        </Box>

        <IconButton onClick={onClose} sx={{ color: '#94A3B8', '&:hover': { color: 'white' } }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Content Body */}
      <DialogContent sx={{ flexGrow: 1, p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#0B0F19' }}>
        {loading && (
          <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
            <CircularProgress size={44} sx={{ color: '#6366F1' }} />
            <Typography color="#94A3B8">Rendering high-resolution preview...</Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', border: '1px solid #7F1D1D' }}>
            {error}
          </Alert>
        )}

        {!loading && !error && blobUrl && (
          <Box
            sx={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              borderRadius: 2,
              border: '1px solid #1E293B',
              bgcolor: '#0F172A',
            }}
          >
            {isPdf ? (
              <iframe
                src={`${blobUrl}#toolbar=0&navpanes=0`}
                title={certificate.recipient_name}
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            ) : (
              <img
                src={blobUrl}
                alt={certificate.recipient_name}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                }}
              />
            )}
          </Box>
        )}
      </DialogContent>

      {/* Actions */}
      <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #1E293B', justifyContent: 'space-between' }}>
        <Typography variant="caption" color="#64748B">
          Generated {new Date(certificate.created_at).toLocaleString()}
        </Typography>

        <Stack direction="row" spacing={2}>
          <Button onClick={onClose} sx={{ color: '#94A3B8' }}>
            Close
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleDownload}
            sx={{
              bgcolor: '#6366F1',
              fontWeight: 600,
              textTransform: 'none',
              px: 3,
              '&:hover': { bgcolor: '#4F46E5' },
            }}
          >
            Download {certificate.output_format.toUpperCase()}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
