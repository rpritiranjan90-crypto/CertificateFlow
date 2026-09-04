import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  Chip,
  Stack,
  TextField,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BlockIcon from '@mui/icons-material/Block';
import RestoreIcon from '@mui/icons-material/Restore';
import HistoryIcon from '@mui/icons-material/History';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

import { Certificate } from '../../types/certificate';
import { revokeCertificate, restoreCertificate } from '../../services/verificationService';

interface CertificateVerificationPanelProps {
  open: boolean;
  certificate: Certificate | null;
  projectId: string;
  onClose: () => void;
  onCertificateUpdated: (updatedCert: Certificate) => void;
  onOpenHistory: (cert: Certificate) => void;
}

export const CertificateVerificationPanel: React.FC<CertificateVerificationPanelProps> = ({
  open,
  certificate,
  projectId,
  onClose,
  onCertificateUpdated,
  onOpenHistory,
}) => {
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [reason, setReason] = useState('');
  const [showRevokeInput, setShowRevokeInput] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!certificate) return null;

  const isRevoked = certificate.verification_status === 'revoked';
  const vCode = certificate.verification_code || `CF-${certificate.id.slice(0, 12).toUpperCase()}`;
  const verificationUrl = `${window.location.origin}/verify/${vCode}`;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(verificationUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async () => {
    setRevoking(true);
    setErrorMsg(null);
    try {
      const updated = await revokeCertificate(projectId, certificate.id, reason);
      onCertificateUpdated(updated);
      setShowRevokeInput(false);
      setReason('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to revoke certificate');
    } finally {
      setRevoking(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    setErrorMsg(null);
    try {
      const updated = await restoreCertificate(projectId, certificate.id);
      onCertificateUpdated(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to restore certificate');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#131C2E',
          color: 'white',
          borderRadius: 3,
          border: '1px solid #1E293B',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
        },
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <VerifiedUserIcon sx={{ color: '#6366F1' }} />
          <Typography variant="h6" fontWeight={700}>
            Certificate Verification & Integrity
          </Typography>
        </Stack>
        <IconButton onClick={onClose} size="small" sx={{ color: '#94A3B8' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ borderColor: '#1E293B', p: 3 }}>
        {errorMsg && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#F87171' }}>
            {errorMsg}
          </Alert>
        )}

        {/* Certificate Identity Info */}
        <Box mb={3} p={2} bgcolor="#0B0F19" borderRadius={2} border="1px solid #1E293B">
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
            <Typography variant="caption" color="#94A3B8" fontWeight={700} textTransform="uppercase">
              Recipient
            </Typography>
            <Chip
              label={isRevoked ? 'REVOKED' : 'VALID & AUTHENTIC'}
              size="small"
              sx={{
                bgcolor: isRevoked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                color: isRevoked ? '#F87171' : '#34D399',
                border: `1px solid ${isRevoked ? '#DC2626' : '#059669'}`,
                fontWeight: 700,
                fontSize: '0.65rem',
              }}
            />
          </Stack>
          <Typography variant="h6" fontWeight={700} color="white">
            {certificate.recipient_name}
          </Typography>
          <Typography variant="caption" color="#64748B" fontFamily="monospace">
            ID: {certificate.certificate_id}
          </Typography>
        </Box>

        {/* Public Verification Code & Link */}
        <Box mb={3}>
          <Typography variant="subtitle2" color="#CBD5E1" fontWeight={600} mb={1}>
            Public Verification Code
          </Typography>
          <Box
            p={1.5}
            bgcolor="#0B0F19"
            borderRadius={2}
            border="1px solid #334155"
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="body1" fontFamily="monospace" fontWeight={700} color="#38BDF8">
              {vCode}
            </Typography>
            <Tooltip title={copied ? 'Copied!' : 'Copy Verification URL'}>
              <Button
                size="small"
                variant="outlined"
                onClick={handleCopyUrl}
                startIcon={copied ? <CheckCircleIcon color="success" /> : <ContentCopyIcon />}
                sx={{
                  color: copied ? '#34D399' : '#94A3B8',
                  borderColor: '#334155',
                  textTransform: 'none',
                  fontSize: '0.75rem',
                }}
              >
                {copied ? 'Copied' : 'Copy URL'}
              </Button>
            </Tooltip>
          </Box>
        </Box>

        {/* Public Verification Page Direct Link */}
        <Box mb={3}>
          <Button
            fullWidth
            variant="contained"
            color="secondary"
            href={verificationUrl}
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<OpenInNewIcon fontSize="small" />}
            sx={{
              bgcolor: 'rgba(99, 102, 241, 0.15)',
              color: '#818CF8',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              textTransform: 'none',
              fontWeight: 600,
              py: 1,
              '&:hover': { bgcolor: 'rgba(99, 102, 241, 0.25)' },
            }}
          >
            Open Public Verification Page
          </Button>
        </Box>

        <Divider sx={{ borderColor: '#1E293B', my: 2 }} />

        {/* Revocation & History Actions */}
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2" color="#CBD5E1" fontWeight={600}>
              Status & Audit History
            </Typography>
            <Button
              size="small"
              startIcon={<HistoryIcon />}
              onClick={() => onOpenHistory(certificate)}
              sx={{ color: '#38BDF8', textTransform: 'none', fontWeight: 600 }}
            >
              View Verification Logs
            </Button>
          </Stack>

          {isRevoked ? (
            <Box p={2} bgcolor="rgba(239, 68, 68, 0.1)" borderRadius={2} border="1px solid rgba(239, 68, 68, 0.3)">
              <Typography variant="caption" color="#F87171" fontWeight={700} textTransform="uppercase">
                Revocation Info
              </Typography>
              <Typography variant="body2" color="#FCA5A5" mt={0.5}>
                Reason: {certificate.revocation_reason || 'Revoked by administrator'}
              </Typography>
              {certificate.revoked_at && (
                <Typography variant="caption" color="#94A3B8" display="block" mt={0.5}>
                  Revoked on: {new Date(certificate.revoked_at).toLocaleString()}
                </Typography>
              )}
              <Button
                variant="contained"
                size="small"
                disabled={restoring}
                onClick={handleRestore}
                startIcon={restoring ? <CircularProgress size={16} /> : <RestoreIcon />}
                sx={{
                  mt: 2,
                  bgcolor: '#10B981',
                  color: 'white',
                  textTransform: 'none',
                  fontWeight: 600,
                  '&:hover': { bgcolor: '#059669' },
                }}
              >
                {restoring ? 'Restoring...' : 'Restore Certificate'}
              </Button>
            </Box>
          ) : (
            <Box>
              {!showRevokeInput ? (
                <Button
                  variant="outlined"
                  color="error"
                  size="small"
                  startIcon={<BlockIcon />}
                  onClick={() => setShowRevokeInput(true)}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Revoke Certificate
                </Button>
              ) : (
                <Box p={2} bgcolor="#0B0F19" borderRadius={2} border="1px solid #334155">
                  <Typography variant="caption" color="#F87171" fontWeight={600} mb={1} display="block">
                    Provide reason for certificate revocation:
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g. Course requirements not fulfilled / Issued in error"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    sx={{
                      mb: 1.5,
                      '& .MuiOutlinedInput-root': {
                        bgcolor: '#131C2E',
                        color: 'white',
                        '& fieldset': { borderColor: '#334155' },
                      },
                    }}
                  />
                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="contained"
                      color="error"
                      size="small"
                      disabled={revoking}
                      onClick={handleRevoke}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {revoking ? 'Revoking...' : 'Confirm Revocation'}
                    </Button>
                    <Button
                      variant="text"
                      size="small"
                      onClick={() => setShowRevokeInput(false)}
                      sx={{ color: '#94A3B8', textTransform: 'none' }}
                    >
                      Cancel
                    </Button>
                  </Stack>
                </Box>
              )}
            </Box>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2, borderColor: '#1E293B' }}>
        <Button onClick={onClose} sx={{ color: '#94A3B8', textTransform: 'none' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
