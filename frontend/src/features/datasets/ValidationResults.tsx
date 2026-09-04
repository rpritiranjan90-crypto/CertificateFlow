import React, { useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RefreshIcon from '@mui/icons-material/Refresh';

import { Dataset, ValidationSummary } from '../../types/dataset';
import { validateDataset } from '../../services/datasetService';

interface ValidationResultsProps {
  projectId: string;
  dataset: Dataset;
  onValidationComplete: (updatedDataset: Dataset) => void;
}

export const ValidationResults: React.FC<ValidationResultsProps> = ({
  projectId,
  dataset,
  onValidationComplete,
}) => {
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summary: ValidationSummary | null = dataset.validation_summary || null;

  const handleRunValidation = async () => {
    try {
      setIsValidating(true);
      setError(null);
      const res = await validateDataset(projectId, dataset.id);
      onValidationComplete({
        ...dataset,
        status: res.status,
        validation_summary: res.validation_summary,
      });
    } catch (err: any) {
      setError(err.message || 'Validation failed.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <Box>
      {/* Header & Validate Button */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color="white">
            Dataset Validation & Integrity Engine
          </Typography>
          <Typography variant="body2" color="#94A3B8" mt={0.5}>
            Verifies required placeholders, duplicate IDs, invalid date formats, and empty records.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={isValidating ? <CircularProgress size={16} sx={{ color: 'white' }} /> : (summary ? <RefreshIcon /> : <PlayArrowIcon />)}
          onClick={handleRunValidation}
          disabled={isValidating}
          sx={{
            bgcolor: '#6366F1',
            fontWeight: 600,
            textTransform: 'none',
            px: 3,
            '&:hover': { bgcolor: '#4F46E5' },
          }}
        >
          {isValidating ? 'Validating...' : summary ? 'Re-Validate Dataset' : 'Run Validation'}
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5' }}>
          {error}
        </Alert>
      )}

      {/* Summary Statistics Cards */}
      {summary ? (
        <>
          <Grid container spacing={2.5} mb={3}>
            {/* Total Rows */}
            <Grid item xs={12} sm={4}>
              <Card sx={{ bgcolor: '#0F172A', border: '1px solid #1E293B', borderRadius: 2 }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                    Total Processed Rows
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="white" mt={0.5}>
                    {summary.total_rows}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* Valid Rows */}
            <Grid item xs={12} sm={4}>
              <Card sx={{ bgcolor: '#0F172A', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 2 }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="caption" color="#34D399" fontWeight={700} textTransform="uppercase">
                    Valid Records
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="#34D399" mt={0.5}>
                    {summary.valid_rows}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* Error Rows */}
            <Grid item xs={12} sm={4}>
              <Card
                sx={{
                  bgcolor: '#0F172A',
                  border: `1px solid ${summary.error_rows > 0 ? 'rgba(239, 68, 68, 0.3)' : '#1E293B'}`,
                  borderRadius: 2,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Typography
                    variant="caption"
                    color={summary.error_rows > 0 ? '#F87171' : '#64748B'}
                    fontWeight={700}
                    textTransform="uppercase"
                  >
                    Records with Errors
                  </Typography>
                  <Typography
                    variant="h4"
                    fontWeight={800}
                    color={summary.error_rows > 0 ? '#EF4444' : '#94A3B8'}
                    mt={0.5}
                  >
                    {summary.error_rows}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Validation Status Banner */}
          {summary.error_rows === 0 ? (
            <Alert
              icon={<CheckCircleIcon sx={{ color: '#34D399' }} />}
              severity="success"
              sx={{ mb: 3, bgcolor: 'rgba(16, 185, 129, 0.1)', color: '#D1FAE5', border: '1px solid #059669' }}
            >
              <strong>Dataset is 100% Valid!</strong> All {summary.total_rows} records satisfy required recipient names, unique certificate IDs, and date constraints.
            </Alert>
          ) : (
            <Alert
              icon={<ErrorOutlineIcon sx={{ color: '#EF4444' }} />}
              severity="error"
              sx={{ mb: 3, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FEE2E2', border: '1px solid #7F1D1D' }}
            >
              <strong>{summary.error_rows} Error{(summary.error_rows === 1 ? '' : 's')} Detected:</strong> Review the error breakdown below to fix duplicate IDs, missing required values, or invalid dates.
            </Alert>
          )}

          {/* Error Table */}
          {summary.errors && summary.errors.length > 0 && (
            <Box>
              <Typography variant="overline" color="#64748B" fontWeight={700} letterSpacing="0.08em" display="block" mb={1.5}>
                Validation Error Details ({summary.errors.length})
              </Typography>

              <TableContainer
                component={Paper}
                sx={{
                  bgcolor: '#0F172A',
                  backgroundImage: 'none',
                  borderRadius: 2,
                  border: '1px solid #1E293B',
                  maxHeight: 360,
                }}
              >
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ bgcolor: '#131C2E', color: '#64748B', fontWeight: 700, width: 70 }}>
                        Row #
                      </TableCell>
                      <TableCell sx={{ bgcolor: '#131C2E', color: '#64748B', fontWeight: 700, width: 140 }}>
                        Column / Field
                      </TableCell>
                      <TableCell sx={{ bgcolor: '#131C2E', color: '#64748B', fontWeight: 700, width: 120 }}>
                        Error Code
                      </TableCell>
                      <TableCell sx={{ bgcolor: '#131C2E', color: '#64748B', fontWeight: 700 }}>
                        Error Description
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {summary.errors.map((err, idx) => (
                      <TableRow key={idx} sx={{ '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.04)' } }}>
                        <TableCell sx={{ color: '#F87171', fontWeight: 700, borderBottom: '1px solid #1E293B' }}>
                          {err.row === 0 ? 'Global' : err.row}
                        </TableCell>
                        <TableCell sx={{ color: '#E2E8F0', borderBottom: '1px solid #1E293B' }}>
                          <code>{err.column}</code>
                        </TableCell>
                        <TableCell sx={{ borderBottom: '1px solid #1E293B' }}>
                          <Chip
                            label={err.code}
                            size="small"
                            sx={{
                              bgcolor: 'rgba(239, 68, 68, 0.15)',
                              color: '#FCA5A5',
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              height: 20,
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ color: '#CBD5E1', borderBottom: '1px solid #1E293B' }}>
                          {err.message}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </>
      ) : (
        <Box
          p={6}
          textAlign="center"
          bgcolor="#0F172A"
          borderRadius={2}
          border="1px dashed #334155"
        >
          <PlayArrowIcon sx={{ fontSize: 44, color: '#6366F1', mb: 1 }} />
          <Typography variant="h6" fontWeight={700} color="white" gutterBottom>
            Validation Not Run Yet
          </Typography>
          <Typography variant="body2" color="#94A3B8" maxWidth={420} mx="auto" mb={2.5}>
            Click "Run Validation" above to verify all {dataset.row_count} records against required name fields, duplicate IDs, and date formats.
          </Typography>
          <Button
            variant="contained"
            onClick={handleRunValidation}
            disabled={isValidating}
            sx={{ bgcolor: '#6366F1', fontWeight: 600, textTransform: 'none', px: 3, '&:hover': { bgcolor: '#4F46E5' } }}
          >
            {isValidating ? 'Validating...' : 'Run Validation'}
          </Button>
        </Box>
      )}
    </Box>
  );
};
