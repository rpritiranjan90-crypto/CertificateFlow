import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Stack,
  TextField,
  IconButton,
  Tooltip,
  Alert,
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
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';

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
          bgcolor: '#10131A',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12) 0%, transparent 70%)',
          color: 'white',
          borderRadius: '18px',
          border: '1px solid var(--cf-border)',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)',
        },
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--cf-border)' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
            <VerifiedUserIcon fontSize="small" />
          </div>
          <Typography variant="h6" fontWeight={700}>
            Certificate Verification & Integrity
          </Typography>
        </Stack>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{
            color: 'var(--cf-text-muted)',
            border: '1px solid var(--cf-border)',
            bgcolor: 'rgba(255,255,255,0.02)',
            '&:hover': { color: 'white' },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {errorMsg && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: '10px', bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#F87171', border: '1px solid rgba(239,68,68,0.3)' }}>
            {errorMsg}
          </Alert>
        )}

        {/* Certificate Identity Info */}
        <Box mb={3} p={2.5} bgcolor="rgba(8, 9, 13, 0.7)" borderRadius="12px" border="1px solid var(--cf-border)">
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
            <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase">
              Recipient
            </Typography>
            {isRevoked ? (
              <CFBadge variant="danger" label="REVOKED" />
            ) : (
              <CFBadge variant="success" dot label="VALID & AUTHENTIC" />
            )}
          </Stack>
          <Typography variant="h6" fontWeight={700} color="white">
            {certificate.recipient_name}
          </Typography>
          <Typography variant="caption" color="var(--cf-text-muted)" fontFamily="monospace">
            ID: {certificate.certificate_id}
          </Typography>
        </Box>

        {/* Public Verification Code & Link */}
        <Box mb={3}>
          <Typography variant="subtitle2" color="white" fontWeight={600} mb={1}>
            Public Verification Code
          </Typography>
          <Box
            p={1.5}
            bgcolor="rgba(8, 9, 13, 0.7)"
            borderRadius="10px"
            border="1px solid var(--cf-border)"
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="body1" fontFamily="monospace" fontWeight={700} color="#38BDF8">
              {vCode}
            </Typography>
            <Tooltip title={copied ? 'Copied!' : 'Copy Verification URL'}>
              <CFButton
                size="sm"
                variant="secondary"
                onClick={handleCopyUrl}
                startIcon={copied ? <CheckCircleIcon sx={{ color: '#34D399', fontSize: 16 }} /> : <ContentCopyIcon sx={{ fontSize: 16 }} />}
              >
                {copied ? 'Copied' : 'Copy URL'}
              </CFButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Public Verification Page Direct Link */}
        <Box mb={3}>
          <a
            href={verificationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-cf-md bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 font-semibold text-xs transition-all shadow-sm"
          >
            <span>Open Public Verification Page</span>
            <OpenInNewIcon sx={{ fontSize: 16 }} />
          </a>
        </Box>

        <Divider sx={{ borderColor: 'var(--cf-border)', my: 2.5 }} />

        {/* Revocation & History Actions */}
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2" color="white" fontWeight={600}>
              Status & Audit History
            </Typography>
            <CFButton
              size="sm"
              variant="ghost"
              startIcon={<HistoryIcon sx={{ fontSize: 16 }} />}
              onClick={() => onOpenHistory(certificate)}
            >
              View Verification Logs
            </CFButton>
          </Stack>

          {isRevoked ? (
            <Box p={2.5} bgcolor="rgba(239, 68, 68, 0.08)" borderRadius="12px" border="1px solid rgba(239, 68, 68, 0.25)">
              <Typography variant="caption" color="#F87171" fontWeight={700} textTransform="uppercase">
                Revocation Info
              </Typography>
              <Typography variant="body2" color="#FCA5A5" mt={0.5}>
                Reason: {certificate.revocation_reason || 'Revoked by administrator'}
              </Typography>
              {certificate.revoked_at && (
                <Typography variant="caption" color="var(--cf-text-muted)" display="block" mt={0.5}>
                  Revoked on: {new Date(certificate.revoked_at).toLocaleString()}
                </Typography>
              )}
              <div className="mt-3">
                <CFButton
                  variant="primary"
                  size="sm"
                  disabled={restoring}
                  loading={restoring}
                  onClick={handleRestore}
                  startIcon={<RestoreIcon sx={{ fontSize: 16 }} />}
                >
                  Restore Certificate
                </CFButton>
              </div>
            </Box>
          ) : (
            <Box>
              {!showRevokeInput ? (
                <CFButton
                  variant="danger"
                  size="sm"
                  startIcon={<BlockIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setShowRevokeInput(true)}
                >
                  Revoke Certificate
                </CFButton>
              ) : (
                <Box p={2.5} bgcolor="rgba(8, 9, 13, 0.7)" borderRadius="12px" border="1px solid var(--cf-border)">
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
                      mb: 2,
                      '& .MuiOutlinedInput-root': {
                        bgcolor: 'rgba(16, 19, 26, 0.8)',
                        color: 'white',
                        borderRadius: '8px',
                        '& fieldset': { borderColor: 'var(--cf-border)' },
                      },
                    }}
                  />
                  <Stack direction="row" spacing={1.5}>
                    <CFButton
                      variant="danger"
                      size="sm"
                      disabled={revoking}
                      loading={revoking}
                      onClick={handleRevoke}
                    >
                      Confirm Revocation
                    </CFButton>
                    <CFButton
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowRevokeInput(false)}
                    >
                      Cancel
                    </CFButton>
                  </Stack>
                </Box>
              )}
            </Box>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2.5, borderTop: '1px solid var(--cf-border)' }}>
        <CFButton variant="ghost" size="sm" onClick={onClose}>
          Close
        </CFButton>
      </DialogActions>
    </Dialog>
  );
};
