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
  Chip,
  IconButton,
  Button,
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

  const getResultChip = (result: string) => {
    switch (result.toLowerCase()) {
      case 'valid':
        return (
          <Chip
            label="VALID"
            size="small"
            sx={{
              bgcolor: 'rgba(16, 185, 129, 0.15)',
              color: '#34D399',
              border: '1px solid #059669',
              fontWeight: 700,
              fontSize: '0.65rem',
            }}
          />
        );
      case 'revoked':
        return (
          <Chip
            label="REVOKED"
            size="small"
            sx={{
              bgcolor: 'rgba(239, 68, 68, 0.15)',
              color: '#F87171',
              border: '1px solid #DC2626',
              fontWeight: 700,
              fontSize: '0.65rem',
            }}
          />
        );
      case 'not_found':
        return (
          <Chip
            label="NOT FOUND"
            size="small"
            sx={{
              bgcolor: 'rgba(148, 163, 184, 0.15)',
              color: '#94A3B8',
              border: '1px solid #475569',
              fontWeight: 700,
              fontSize: '0.65rem',
            }}
          />
        );
      default:
        return (
          <Chip
            label={result.toUpperCase()}
            size="small"
            sx={{
              bgcolor: 'rgba(245, 158, 11, 0.15)',
              color: '#FBBF24',
              border: '1px solid #D97706',
              fontWeight: 700,
              fontSize: '0.65rem',
            }}
          />
        );
    }
  };

  const getMethodIcon = (method: string) => {
    if (method === 'qr') {
      return (
        <Stack direction="row" spacing={0.5} alignItems="center">
          <QrCode2Icon sx={{ fontSize: 16, color: '#38BDF8' }} />
          <Typography variant="caption" color="#38BDF8" fontWeight={600}>
            QR Scan
          </Typography>
        </Stack>
      );
    }
    if (method === 'code') {
      return (
        <Stack direction="row" spacing={0.5} alignItems="center">
          <KeyboardIcon sx={{ fontSize: 16, color: '#A855F7' }} />
          <Typography variant="caption" color="#A855F7" fontWeight={600}>
            Manual Code
          </Typography>
        </Stack>
      );
    }
    return (
      <Stack direction="row" spacing={0.5} alignItems="center">
        <ApiIcon sx={{ fontSize: 16, color: '#94A3B8' }} />
        <Typography variant="caption" color="#94A3B8" fontWeight={600}>
          API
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
          <HistoryIcon sx={{ color: '#38BDF8' }} />
          <Typography variant="h6" fontWeight={700}>
            Verification Audit Log — {certificate.recipient_name}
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

        <TableContainer component={Paper} sx={{ bgcolor: '#0B0F19', borderRadius: 2, border: '1px solid #1E293B' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                  TIMESTAMP
                </TableCell>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                  RESULT
                </TableCell>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                  METHOD
                </TableCell>
                <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                  USER AGENT
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, borderColor: '#1E293B' }}>
                    <CircularProgress size={30} sx={{ color: '#6366F1', mb: 1 }} />
                    <Typography variant="body2" color="#94A3B8">
                      Loading verification history...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, borderColor: '#1E293B' }}>
                    <Typography variant="body2" color="#94A3B8">
                      No verification attempts recorded for this certificate yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id} sx={{ borderColor: '#1E293B' }}>
                    <TableCell sx={{ color: '#CBD5E1', fontSize: '0.8rem', borderColor: '#1E293B' }}>
                      {new Date(log.verified_at).toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ borderColor: '#1E293B' }}>{getResultChip(log.verification_result)}</TableCell>
                    <TableCell sx={{ borderColor: '#1E293B' }}>{getMethodIcon(log.verification_method)}</TableCell>
                    <TableCell sx={{ color: '#64748B', fontSize: '0.75rem', borderColor: '#1E293B', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.user_agent || 'Unknown'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        {total > pageSize && (
          <Box display="flex" justifyContent="space-between" alignItems="center" mt={2}>
            <Typography variant="caption" color="#94A3B8">
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
            </Typography>
            <Stack direction="row" spacing={1}>
              <IconButton
                size="small"
                disabled={page <= 1 || loading}
                onClick={() => fetchLogs(page - 1)}
                sx={{ color: '#94A3B8', border: '1px solid #334155' }}
              >
                <NavigateBeforeIcon fontSize="small" />
              </IconButton>
              <Typography variant="caption" color="white" alignSelf="center">
                {page} / {totalPages}
              </Typography>
              <IconButton
                size="small"
                disabled={page >= totalPages || loading}
                onClick={() => fetchLogs(page + 1)}
                sx={{ color: '#94A3B8', border: '1px solid #334155' }}
              >
                <NavigateNextIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, borderColor: '#1E293B' }}>
        <Button onClick={onClose} sx={{ color: '#94A3B8', textTransform: 'none' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
