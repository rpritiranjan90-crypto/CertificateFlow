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
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

import { Certificate } from '../../types/certificate';
import { CFBadge } from '../../components/ui/CFBadge';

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
                  <SearchIcon sx={{ color: 'var(--cf-text-muted)' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              flexGrow: 1,
              bgcolor: 'rgba(8, 9, 13, 0.6)',
              borderRadius: '10px',
              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--cf-border)' },
              '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--cf-accent-primary)' },
              '& .MuiInputBase-input': { color: 'white' },
            }}
          />

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <Select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              displayEmpty
              sx={{
                bgcolor: 'rgba(8, 9, 13, 0.6)',
                borderRadius: '10px',
                color: 'white',
                '& fieldset': { borderColor: 'var(--cf-border)' },
                '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
                '& .MuiSvgIcon-root': { color: 'var(--cf-text-muted)' },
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
          <Typography variant="caption" color="var(--cf-text-muted)">
            Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </Typography>

          <IconButton
            size="small"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            sx={{
              color: 'var(--cf-text-muted)',
              border: '1px solid var(--cf-border)',
              borderRadius: '8px',
              bgcolor: 'rgba(255,255,255,0.02)',
              '&:disabled': { opacity: 0.3 },
              '&:hover': { bgcolor: 'rgba(255,255,255,0.06)' },
            }}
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
            sx={{
              color: 'var(--cf-text-muted)',
              border: '1px solid var(--cf-border)',
              borderRadius: '8px',
              bgcolor: 'rgba(255,255,255,0.02)',
              '&:disabled': { opacity: 0.3 },
              '&:hover': { bgcolor: 'rgba(255,255,255,0.06)' },
            }}
          >
            <NavigateNextIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Certificates Table */}
      <TableContainer
        component={Paper}
        sx={{
          bgcolor: 'rgba(16, 19, 26, 0.7)',
          backgroundImage: 'none',
          borderRadius: '14px',
          border: '1px solid var(--cf-border)',
          overflow: 'hidden',
          boxShadow: '0 8px 30px -4px rgba(0,0,0,0.5)',
        }}
      >
        <Table size="medium">
          <TableHead sx={{ bgcolor: 'rgba(8, 9, 13, 0.95)' }}>
            <TableRow>
              <TableCell sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                CERTIFICATE ID
              </TableCell>
              <TableCell sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                RECIPIENT NAME
              </TableCell>
              <TableCell sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                FORMAT
              </TableCell>
              <TableCell sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                STATUS
              </TableCell>
              <TableCell sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                VERIFICATION
              </TableCell>
              <TableCell sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                CREATED
              </TableCell>
              <TableCell align="right" sx={{ color: 'var(--cf-text-muted)', fontWeight: 700, fontSize: '0.75rem', borderColor: 'var(--cf-border)' }}>
                ACTIONS
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8, borderColor: 'var(--cf-border)' }}>
                  <CircularProgress size={36} sx={{ color: 'var(--cf-accent-primary)', mb: 1 }} />
                  <Typography color="var(--cf-text-muted)">Loading certificates...</Typography>
                </TableCell>
              </TableRow>
            ) : certificates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8, borderColor: 'var(--cf-border)' }}>
                  <Typography variant="body1" color="#CBD5E1" fontWeight={600} mb={0.5}>
                    No certificates found
                  </Typography>
                  <Typography variant="body2" color="var(--cf-text-muted)">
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
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.03)' },
                      borderColor: 'var(--cf-border)',
                    }}
                  >
                    {/* Certificate ID */}
                    <TableCell sx={{ borderColor: 'var(--cf-border)', color: 'white', fontWeight: 600, fontFamily: 'monospace' }}>
                      {cert.certificate_id}
                    </TableCell>

                    {/* Recipient Name */}
                    <TableCell sx={{ borderColor: 'var(--cf-border)', color: '#F1F5F9', fontWeight: 600 }}>
                      {cert.recipient_name}
                    </TableCell>

                    {/* Format */}
                    <TableCell sx={{ borderColor: 'var(--cf-border)' }}>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        isPdf
                          ? 'bg-red-500/10 text-red-400 border-red-500/30'
                          : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                      }`}>
                        {isPdf ? <PictureAsPdfIcon sx={{ fontSize: 13 }} /> : <ImageIcon sx={{ fontSize: 13 }} />}
                        {cert.output_format.toUpperCase()}
                      </span>
                    </TableCell>

                    {/* Status */}
                    <TableCell sx={{ borderColor: 'var(--cf-border)' }}>
                      {cert.status === 'generated' ? (
                        <CFBadge variant="success" dot label="Generated" />
                      ) : (
                        <CFBadge variant="danger" dot label="Failed" />
                      )}
                    </TableCell>

                    {/* Verification Status */}
                    <TableCell sx={{ borderColor: 'var(--cf-border)' }}>
                      {isRevoked ? (
                        <CFBadge variant="danger" label="Revoked" />
                      ) : (
                        <CFBadge variant="success" label="Valid" />
                      )}
                    </TableCell>

                    {/* Date */}
                    <TableCell sx={{ borderColor: 'var(--cf-border)', color: 'var(--cf-text-muted)', fontSize: '0.85rem' }}>
                      {new Date(cert.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </TableCell>

                    {/* Actions */}
                    <TableCell align="right" sx={{ borderColor: 'var(--cf-border)' }}>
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
                                  border: '1px solid rgba(168, 85, 247, 0.2)',
                                  '&:hover': { bgcolor: 'rgba(168, 85, 247, 0.25)' },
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
                                  border: '1px solid rgba(56, 189, 248, 0.2)',
                                  '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.25)' },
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
                                  border: '1px solid rgba(16, 185, 129, 0.2)',
                                  '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.25)' },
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
                              border: '1px solid rgba(239, 68, 68, 0.2)',
                              '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.25)' },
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
