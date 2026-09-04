import React from 'react';
import {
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
  Tooltip,
  TextField,
  InputAdornment,
  FormControl,
  Select,
  MenuItem,
  CircularProgress,
  Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

import { Certificate } from '../../types/certificate';

interface CertificateListProps {
  certificates: Certificate[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  search: string;
  statusFilter: string;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onPageChange: (newPage: number) => void;
  onPreview: (cert: Certificate) => void;
  onDownload: (cert: Certificate) => void;
  onDelete: (cert: Certificate) => void;
  onVerify: (cert: Certificate) => void;
}

export const CertificateList: React.FC<CertificateListProps> = ({
  certificates,
  total,
  page,
  pageSize,
  loading,
  search,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onPageChange,
  onPreview,
  onDownload,
  onDelete,
  onVerify,
}) => {
  const totalPages = Math.ceil(total / pageSize);

  const getStatusChip = (status: string) => {
    if (status === 'generated') {
      return (
        <Chip
          icon={<CheckCircleOutlineIcon sx={{ fontSize: 16, color: '#34D399 !important' }} />}
          label="GENERATED"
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
    }
    return (
      <Chip
        icon={<ErrorOutlineIcon sx={{ fontSize: 16, color: '#F87171 !important' }} />}
        label="FAILED"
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
  };

  return (
    <Box>
      {/* Search & Filter Toolbar */}
      <Box
        display="flex"
        flexDirection={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        gap={2}
        mb={3}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexGrow={1} maxWidth={{ sm: 540 }}>
          <TextField
            size="small"
            placeholder="Search recipient name or certificate ID..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#64748B' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              flexGrow: 1,
              bgcolor: '#131C2E',
              borderRadius: 2,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#334155' },
              '& .MuiInputBase-input': { color: 'white' },
            }}
          />

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <Select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              displayEmpty
              sx={{
                bgcolor: '#131C2E',
                color: 'white',
                '& fieldset': { borderColor: '#334155' },
                '& .MuiSvgIcon-root': { color: '#94A3B8' },
              }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="generated">Generated</MenuItem>
              <MenuItem value="failed">Failed</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        {/* Pagination Controls */}
        <Box display="flex" alignItems="center" gap={1} justifyContent={{ xs: 'space-between', sm: 'flex-end' }}>
          <Typography variant="caption" color="#94A3B8">
            Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </Typography>

          <IconButton
            size="small"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            sx={{ color: '#94A3B8', border: '1px solid #334155', '&:disabled': { opacity: 0.3 } }}
          >
            <NavigateBeforeIcon fontSize="small" />
          </IconButton>

          <Typography variant="caption" fontWeight={600} color="white" px={0.5}>
            {page} / {totalPages || 1}
          </Typography>

          <IconButton
            size="small"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            sx={{ color: '#94A3B8', border: '1px solid #334155', '&:disabled': { opacity: 0.3 } }}
          >
            <NavigateNextIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Certificates Table */}
      <TableContainer
        component={Paper}
        sx={{
          bgcolor: '#131C2E',
          borderRadius: 3,
          border: '1px solid #1E293B',
          overflow: 'hidden',
          boxShadow: '0 4px 20px -2px rgba(0,0,0,0.4)',
        }}
      >
        <Table size="medium">
          <TableHead sx={{ bgcolor: '#0B0F19' }}>
            <TableRow>
              <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                CERTIFICATE ID
              </TableCell>
              <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                RECIPIENT NAME
              </TableCell>
              <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                FORMAT
              </TableCell>
              <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                STATUS
              </TableCell>
              <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                VERIFICATION
              </TableCell>
              <TableCell sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                CREATED
              </TableCell>
              <TableCell align="right" sx={{ color: '#94A3B8', fontWeight: 700, fontSize: '0.75rem', borderColor: '#1E293B' }}>
                ACTIONS
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8, borderColor: '#1E293B' }}>
                  <CircularProgress size={36} sx={{ color: '#6366F1', mb: 1 }} />
                  <Typography color="#94A3B8">Loading certificates...</Typography>
                </TableCell>
              </TableRow>
            ) : certificates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8, borderColor: '#1E293B' }}>
                  <Typography variant="body1" color="#CBD5E1" fontWeight={600} mb={0.5}>
                    No certificates found
                  </Typography>
                  <Typography variant="body2" color="#64748B">
                    {search ? 'Try adjusting your search filters.' : 'Click "Generate Certificates" above to create your first batch.'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              certificates.map((cert) => {
                const isPdf = cert.output_format.toLowerCase() === 'pdf';
                const isRevoked = cert.verification_status === 'revoked';

                return (
                  <TableRow
                    key={cert.id}
                    sx={{
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                      borderColor: '#1E293B',
                    }}
                  >
                    {/* Certificate ID */}
                    <TableCell sx={{ borderColor: '#1E293B', color: 'white', fontWeight: 600, fontFamily: 'monospace' }}>
                      {cert.certificate_id}
                    </TableCell>

                    {/* Recipient Name */}
                    <TableCell sx={{ borderColor: '#1E293B', color: '#F1F5F9', fontWeight: 600 }}>
                      {cert.recipient_name}
                    </TableCell>

                    {/* Format */}
                    <TableCell sx={{ borderColor: '#1E293B' }}>
                      <Chip
                        icon={isPdf ? <PictureAsPdfIcon fontSize="small" /> : <ImageIcon fontSize="small" />}
                        label={cert.output_format.toUpperCase()}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: isPdf ? 'rgba(239, 68, 68, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                          color: isPdf ? '#F87171' : '#38BDF8',
                          border: `1px solid ${isPdf ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.3)'}`,
                        }}
                      />
                    </TableCell>

                    {/* Status */}
                    <TableCell sx={{ borderColor: '#1E293B' }}>
                      {getStatusChip(cert.status)}
                    </TableCell>

                    {/* Verification Status */}
                    <TableCell sx={{ borderColor: '#1E293B' }}>
                      <Chip
                        label={isRevoked ? 'REVOKED' : 'VALID'}
                        size="small"
                        sx={{
                          height: 22,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: isRevoked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                          color: isRevoked ? '#F87171' : '#34D399',
                          border: `1px solid ${isRevoked ? '#DC2626' : '#059669'}`,
                        }}
                      />
                    </TableCell>

                    {/* Date */}
                    <TableCell sx={{ borderColor: '#1E293B', color: '#94A3B8', fontSize: '0.85rem' }}>
                      {new Date(cert.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </TableCell>

                    {/* Actions */}
                    <TableCell align="right" sx={{ borderColor: '#1E293B' }}>
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {cert.status === 'generated' && (
                          <>
                            <Tooltip title="Verification & Public Page">
                              <IconButton
                                size="small"
                                onClick={() => onVerify(cert)}
                                sx={{
                                  color: '#A855F7',
                                  bgcolor: 'rgba(168, 85, 247, 0.1)',
                                  '&:hover': { bgcolor: 'rgba(168, 85, 247, 0.2)' },
                                }}
                              >
                                <VerifiedUserIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Preview Certificate">
                              <IconButton
                                size="small"
                                onClick={() => onPreview(cert)}
                                sx={{
                                  color: '#38BDF8',
                                  bgcolor: 'rgba(56, 189, 248, 0.1)',
                                  '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.2)' },
                                }}
                              >
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Download File">
                              <IconButton
                                size="small"
                                onClick={() => onDownload(cert)}
                                sx={{
                                  color: '#10B981',
                                  bgcolor: 'rgba(16, 185, 129, 0.1)',
                                  '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.2)' },
                                }}
                              >
                                <DownloadIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}

                        <Tooltip title="Delete Certificate">
                          <IconButton
                            size="small"
                            onClick={() => onDelete(cert)}
                            sx={{
                              color: '#EF4444',
                              bgcolor: 'rgba(239, 68, 68, 0.1)',
                              '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.2)' },
                            }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};
