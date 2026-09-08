import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  CircularProgress,
  Stack,
  Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import HistoryIcon from '@mui/icons-material/History';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import KeyboardIcon from '@mui/icons-material/Keyboard';
import ApiIcon from '@mui/icons-material/Api';
import { CFBadge } from '../../components/ui/CFBadge';
import { CFButton } from '../../components/ui/CFButton';

import { Certificate } from '../../types/certificate';
import { VerificationLog } from '../../types/verification';
import { getCertificateVerificationHistory } from '../../services/verificationService';

interface VerificationHistoryModalProps {
  open: boolean;
  certificate: Certificate | null;
  projectId: string;
  onClose: () => void;
}

export const VerificationHistoryModal: React.FC<VerificationHistoryModalProps> = ({
  open,
  certificate,
  projectId,
  onClose,
}) => {
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const fetchLogs = async (pageNum: number) => {
    if (!certificate) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getCertificateVerificationHistory(projectId, certificate.id, pageNum, pageSize);
      setLogs(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load verification logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && certificate) {
      setPage(1);
      fetchLogs(1);
    }
  }, [open, certificate]);

  if (!certificate) return null;

  const totalPages = Math.ceil(total / pageSize);

  const getResultBadge = (result: string) => {
    switch (result.toLowerCase()) {
      case 'valid':
        return <CFBadge variant="success" label="VALID" size="sm" dot />;
      case 'revoked':
        return <CFBadge variant="danger" label="REVOKED" size="sm" dot />;
      case 'not_found':
        return <CFBadge variant="neutral" label="NOT FOUND" size="sm" />;
      default:
        return <CFBadge variant="warning" label={result.toUpperCase()} size="sm" />;
    }
  };

  const getMethodIcon = (method: string) => {
    if (method === 'qr') {
      return (
        <Stack direction="row" spacing={1} alignItems="center">
          <QrCode2Icon sx={{ fontSize: 16, color: '#38BDF8' }} />
          <Typography variant="caption" sx={{ color: '#38BDF8', fontWeight: 600 }}>
            QR Scan
          </Typography>
        </Stack>
      );
    }
    if (method === 'code') {
      return (
        <Stack direction="row" spacing={1} alignItems="center">
          <KeyboardIcon sx={{ fontSize: 16, color: '#A855F7' }} />
          <Typography variant="caption" sx={{ color: '#A855F7', fontWeight: 600 }}>
            Manual Code
          </Typography>
        </Stack>
      );
    }
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <ApiIcon sx={{ fontSize: 16, color: '#94A3B8' }} />
        <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 600 }}>
          Direct API
        </Typography>
      </Stack>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: 'rgba(15, 23, 42, 0.95)',
          backdropFilter: 'blur(20px)',
          color: 'white',
          borderRadius: 3,
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
        },
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <HistoryIcon sx={{ fontSize: 18 }} />
          </div>
          <div>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#F1F5F9', letterSpacing: '-0.01em' }}>
              Verification Audit Trail
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8' }}>
              Recipient: <span className="text-white font-medium">{certificate.recipient_name}</span> &bull; {certificate.certificate_id}
            </Typography>
          </div>
        </Stack>
        <IconButton onClick={onClose} size="small" sx={{ color: '#94A3B8', '&:hover': { color: '#F8FAFC' } }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {errorMsg && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#F87171', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            {errorMsg}
          </Alert>
        )}

        <TableContainer component={Paper} sx={{ bgcolor: 'rgba(2, 6, 23, 0.6)', borderRadius: 2, border: '1px solid rgba(255, 255, 255, 0.08)', boxShadow: 'none' }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(255, 255, 255, 0.02)' }}>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.75rem', borderColor: 'rgba(255, 255, 255, 0.06)', py: 1.5 }}>
                  TIMESTAMP
                </TableCell>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.75rem', borderColor: 'rgba(255, 255, 255, 0.06)', py: 1.5 }}>
                  RESULT
                </TableCell>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.75rem', borderColor: 'rgba(255, 255, 255, 0.06)', py: 1.5 }}>
                  METHOD
                </TableCell>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.75rem', borderColor: 'rgba(255, 255, 255, 0.06)', py: 1.5 }}>
                  CLIENT / USER AGENT
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, borderColor: 'rgba(255, 255, 255, 0.06)' }}>
                    <CircularProgress size={28} sx={{ color: '#6366F1', mb: 1.5 }} />
                    <Typography variant="body2" sx={{ color: '#94A3B8', fontSize: '0.8rem' }}>
                      Retrieving cryptographic verification logs...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, borderColor: 'rgba(255, 255, 255, 0.06)' }}>
                    <Typography variant="body2" sx={{ color: '#94A3B8', fontSize: '0.85rem' }}>
                      No public verification attempts recorded for this credential yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id} sx={{ '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.02)' }, borderColor: 'rgba(255, 255, 255, 0.06)' }}>
                    <TableCell sx={{ color: '#CBD5E1', fontSize: '0.8rem', borderColor: 'rgba(255, 255, 255, 0.06)' }}>
                      {new Date(log.verified_at).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ borderColor: 'rgba(255, 255, 255, 0.06)' }}>{getResultBadge(log.verification_result)}</TableCell>
                    <TableCell sx={{ borderColor: 'rgba(255, 255, 255, 0.06)' }}>{getMethodIcon(log.verification_method)}</TableCell>
                    <TableCell sx={{ color: '#64748B', fontSize: '0.75rem', borderColor: 'rgba(255, 255, 255, 0.06)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.user_agent || 'Unknown Client'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        {total > pageSize && (
          <Box display="flex" justifyContent="space-between" alignItems="center" mt={2.5}>
            <Typography variant="caption" sx={{ color: '#94A3B8' }}>
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} events
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <IconButton
                size="small"
                disabled={page <= 1 || loading}
                onClick={() => fetchLogs(page - 1)}
                sx={{ color: '#94A3B8', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: 1.5, '&:disabled': { opacity: 0.3 } }}
              >
                <NavigateBeforeIcon fontSize="small" />
              </IconButton>
              <Typography variant="caption" sx={{ color: '#F1F5F9', fontWeight: 600, px: 0.5 }}>
                {page} / {totalPages}
              </Typography>
              <IconButton
                size="small"
                disabled={page >= totalPages || loading}
                onClick={() => fetchLogs(page + 1)}
                sx={{ color: '#94A3B8', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: 1.5, '&:disabled': { opacity: 0.3 } }}
              >
                <NavigateNextIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
        <CFButton variant="ghost" size="sm" onClick={onClose}>
          Close
        </CFButton>
      </DialogActions>
    </Dialog>
  );
};
