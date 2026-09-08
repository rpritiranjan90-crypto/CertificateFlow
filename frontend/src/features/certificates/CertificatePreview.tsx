import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  CircularProgress,
  IconButton,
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
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';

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
          bgcolor: '#10131A',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.1) 0%, transparent 70%)',
          color: 'white',
          borderRadius: '18px',
          border: '1px solid var(--cf-border)',
          height: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.8), 0 0 40px rgba(99, 102, 241, 0.1)',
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
          px: 3,
          pt: 2.5,
          borderBottom: '1px solid var(--cf-border)',
        }}
      >
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="h6" fontWeight={700}>
              {certificate.recipient_name}
            </Typography>
            <CFBadge
              variant={isPdf ? 'danger' : 'info'}
              size="sm"
              label={
                <span className="flex items-center gap-1">
                  {isPdf ? <PictureAsPdfIcon sx={{ fontSize: 13 }} /> : <ImageIcon sx={{ fontSize: 13 }} />}
                  {certificate.output_format.toUpperCase()}
                </span>
              }
            />
          </Stack>
          <Typography variant="caption" color="var(--cf-text-muted)">
            Certificate ID: <strong style={{ color: '#CBD5E1' }}>{certificate.certificate_id}</strong>
          </Typography>
        </Box>

        <IconButton
          onClick={onClose}
          sx={{
            color: 'var(--cf-text-muted)',
            border: '1px solid var(--cf-border)',
            bgcolor: 'rgba(255,255,255,0.02)',
            '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.06)' },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Content Body */}
      <DialogContent sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(8, 9, 13, 0.6)' }}>
        {loading && (
          <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
            <CircularProgress size={44} sx={{ color: 'var(--cf-accent-primary)' }} />
            <Typography variant="body2" color="var(--cf-text-muted)">Rendering high-resolution preview...</Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '10px' }}>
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
              borderRadius: '12px',
              border: '1px solid var(--cf-border)',
              bgcolor: '#08090D',
              p: 2,
            }}
          >
            {isPdf ? (
              <iframe
                src={`${blobUrl}#toolbar=0&navpanes=0`}
                title={certificate.recipient_name}
                style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px' }}
              />
            ) : (
              <img
                src={blobUrl}
                alt={certificate.recipient_name}
                className="cf-certificate-3d"
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  boxShadow: '0 16px 48px -12px rgba(0, 0, 0, 0.8), 0 0 20px rgba(99, 102, 241, 0.2)',
                  borderRadius: '6px',
                }}
              />
            )}
          </Box>
        )}
      </DialogContent>

      {/* Actions */}
      <DialogActions sx={{ px: 3, py: 2.5, borderTop: '1px solid var(--cf-border)', justifyContent: 'space-between' }}>
        <Typography variant="caption" color="var(--cf-text-muted)">
          Generated {new Date(certificate.created_at).toLocaleString()}
        </Typography>

        <Stack direction="row" spacing={1.5}>
          <CFButton variant="ghost" onClick={onClose}>
            Close
          </CFButton>
          <CFButton
            variant="primary"
            startIcon={<DownloadIcon />}
            onClick={handleDownload}
          >
            Download {certificate.output_format.toUpperCase()}
          </CFButton>
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
