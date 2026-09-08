import React, { useState, useEffect, useCallback } from 'react';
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
  CircularProgress,
  IconButton,
  Tooltip,
} from '@mui/material';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

import { DatasetPreviewResponse } from '../../types/dataset';
import { previewDataset } from '../../services/datasetService';
import { CFBadge } from '../../components/ui/CFBadge';

interface DatasetPreviewProps {
  projectId: string;
  datasetId: string;
}

export const DatasetPreview: React.FC<DatasetPreviewProps> = ({
  projectId,
  datasetId,
}) => {
  const [data, setData] = useState<DatasetPreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const limit = 20;

  const loadPreview = useCallback(async (p: number) => {
    try {
      setLoading(true);
      setError(null);
      const res = await previewDataset(projectId, datasetId, limit, p * limit);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load spreadsheet preview.');
    } finally {
      setLoading(false);
    }
  }, [projectId, datasetId]);

  useEffect(() => {
    loadPreview(page);
  }, [loadPreview, page]);

  if (loading && !data) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" py={8} flexDirection="column" gap={1.5}>
        <CircularProgress size={36} sx={{ color: 'var(--cf-accent-primary)' }} />
        <Typography variant="body2" color="var(--cf-text-muted)">Loading spreadsheet data...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3} bgcolor="rgba(239, 68, 68, 0.1)" borderRadius="10px" border="1px solid rgba(239, 68, 68, 0.3)" color="#FCA5A5">
        <Typography variant="body2">{error}</Typography>
      </Box>
    );
  }

  if (!data || data.rows.length === 0) {
    return (
      <Box p={4} textAlign="center" color="var(--cf-text-muted)">
        <Typography variant="body2">No rows available in this dataset.</Typography>
      </Box>
    );
  }

  const totalPages = Math.ceil(data.total_rows / limit);

  return (
    <Box>
      {/* Header Info & Pagination */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1.5}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <Typography variant="subtitle2" fontWeight={700} color="white">
            Spreadsheet Data Preview
          </Typography>
          <CFBadge variant="neutral" label={`${data.total_rows.toLocaleString()} Rows`} />
          <CFBadge variant="info" label={`${data.column_count} Columns`} />
        </Box>

        <Box display="flex" alignItems="center" gap={1}>
          <Typography variant="caption" color="var(--cf-text-muted)">
            Showing rows {page * limit + 1}–{Math.min((page + 1) * limit, data.total_rows)} of {data.total_rows}
          </Typography>

          <IconButton
            size="small"
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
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
            {page + 1} / {totalPages || 1}
          </Typography>

          <IconButton
            size="small"
            disabled={page >= totalPages - 1 || loading}
            onClick={() => setPage((p) => p + 1)}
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

      {/* Spreadsheet Table */}
      <TableContainer
        component={Paper}
        sx={{
          bgcolor: 'rgba(16, 19, 26, 0.7)',
          backgroundImage: 'none',
          borderRadius: '12px',
          border: '1px solid var(--cf-border)',
          maxHeight: 480,
          overflowX: 'auto',
        }}
      >
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  bgcolor: 'rgba(8, 9, 13, 0.95)',
                  color: 'var(--cf-text-muted)',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  borderBottom: '1px solid var(--cf-border)',
                  width: 60,
                  textAlign: 'center',
                }}
              >
                #
              </TableCell>
              <TableCell
                sx={{
                  bgcolor: 'rgba(8, 9, 13, 0.95)',
                  color: 'var(--cf-text-muted)',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  borderBottom: '1px solid var(--cf-border)',
                  width: 90,
                }}
              >
                Status
              </TableCell>
              {data.headers.map((col) => (
                <TableCell
                  key={col}
                  sx={{
                    bgcolor: 'rgba(8, 9, 13, 0.95)',
                    color: '#E2E8F0',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    borderBottom: '1px solid var(--cf-border)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {col}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.rows.map((row) => {
              const isInvalid = row.validation_status === 'invalid';
              const isValid = row.validation_status === 'valid';

              return (
                <TableRow
                  key={row.row_number}
                  sx={{
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.03)' },
                    bgcolor: isInvalid ? 'rgba(239, 68, 68, 0.04)' : 'inherit',
                  }}
                >
                  <TableCell
                    sx={{
                      color: 'var(--cf-text-muted)',
                      fontSize: '0.75rem',
                      borderBottom: '1px solid var(--cf-border)',
                      textAlign: 'center',
                    }}
                  >
                    {row.row_number}
                  </TableCell>
                  <TableCell sx={{ borderBottom: '1px solid var(--cf-border)' }}>
                    {isInvalid ? (
                      <Tooltip
                        title={
                          <Box>
                            {row.validation_errors?.map((e, i) => (
                              <Typography key={i} variant="caption" display="block">
                                • {e.message}
                              </Typography>
                            ))}
                          </Box>
                        }
                      >
                        <div>
                          <CFBadge variant="danger" size="sm" dot label="Error" />
                        </div>
                      </Tooltip>
                    ) : isValid ? (
                      <CFBadge variant="success" size="sm" dot label="Valid" />
                    ) : (
                      <Typography variant="caption" color="var(--cf-text-muted)">
                        Pending
                      </Typography>
                    )}
                  </TableCell>
                  {data.headers.map((col) => {
                    const val = row.row_data[col];
                    return (
                      <TableCell
                        key={col}
                        sx={{
                          color: val ? '#CBD5E1' : '#475569',
                          fontSize: '0.75rem',
                          borderBottom: '1px solid var(--cf-border)',
                          maxWidth: 240,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontStyle: val ? 'normal' : 'italic',
                        }}
                      >
                        {val || '<empty>'}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};
