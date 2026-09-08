import React, { useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RefreshIcon from '@mui/icons-material/Refresh';
import RuleIcon from '@mui/icons-material/Rule';

import { Dataset, ValidationSummary } from '../../types/dataset';
import { validateDataset } from '../../services/datasetService';
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';
import { CFCard } from '../../components/ui/CFCard';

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
          <Box display="flex" alignItems="center" gap={1}>
            <RuleIcon sx={{ color: 'var(--cf-accent-primary)', fontSize: 20 }} />
            <Typography variant="subtitle1" fontWeight={700} color="white">
              Dataset Validation & Integrity Engine
            </Typography>
          </Box>
          <Typography variant="body2" color="var(--cf-text-muted)" mt={0.5}>
            Verifies required placeholders, duplicate IDs, invalid date formats, and empty records.
          </Typography>
        </Box>

        <CFButton
          variant="primary"
          startIcon={summary ? <RefreshIcon /> : <PlayArrowIcon />}
          onClick={handleRunValidation}
          loading={isValidating}
          disabled={isValidating}
        >
          {summary ? 'Re-Validate Dataset' : 'Run Validation'}
        </CFButton>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', borderRadius: '10px' }}>
          {error}
        </Alert>
      )}

      {/* Summary Statistics Cards */}
      {summary ? (
        <>
          <Grid container spacing={2.5} mb={3}>
            {/* Total Rows */}
            <Grid item xs={12} sm={4}>
              <CFCard className="p-4">
                <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase" letterSpacing="0.05em">
                  Total Rows
                </Typography>
                <Typography variant="h4" fontWeight={800} color="white" mt={0.5}>
                  {summary.total_rows.toLocaleString()}
                </Typography>
              </CFCard>
            </Grid>

            {/* Valid Rows */}
            <Grid item xs={12} sm={4}>
              <CFCard className="p-4 border-emerald-500/30 bg-emerald-950/10">
                <Typography variant="caption" color="#34D399" fontWeight={700} textTransform="uppercase" letterSpacing="0.05em">
                  Valid Records
                </Typography>
                <Typography variant="h4" fontWeight={800} color="#34D399" mt={0.5}>
                  {summary.valid_rows.toLocaleString()}
                </Typography>
              </CFCard>
            </Grid>

            {/* Error Rows */}
            <Grid item xs={12} sm={4}>
              <CFCard className={`p-4 ${summary.error_rows > 0 ? 'border-red-500/30 bg-red-950/10' : ''}`}>
                <Typography
                  variant="caption"
                  color={summary.error_rows > 0 ? '#F87171' : 'var(--cf-text-muted)'}
                  fontWeight={700}
                  textTransform="uppercase"
                  letterSpacing="0.05em"
                >
                  Records with Errors
                </Typography>
                <Typography
                  variant="h4"
                  fontWeight={800}
                  color={summary.error_rows > 0 ? '#EF4444' : 'var(--cf-text-muted)'}
                  mt={0.5}
                >
                  {summary.error_rows.toLocaleString()}
                </Typography>
              </CFCard>
            </Grid>
          </Grid>

          {/* Validation Status Banner */}
          {summary.error_rows === 0 ? (
            <Alert
              icon={<CheckCircleIcon sx={{ color: '#34D399' }} />}
              severity="success"
              sx={{
                mb: 3,
                bgcolor: 'rgba(16, 185, 129, 0.1)',
                color: '#D1FAE5',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '12px',
              }}
            >
              <strong>Dataset is 100% Valid!</strong> All {summary.total_rows} records satisfy required recipient names, unique certificate IDs, and date constraints.
            </Alert>
          ) : (
            <Alert
              icon={<ErrorOutlineIcon sx={{ color: '#EF4444' }} />}
              severity="error"
              sx={{
                mb: 3,
                bgcolor: 'rgba(239, 68, 68, 0.1)',
                color: '#FEE2E2',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '12px',
              }}
            >
              <strong>{summary.error_rows} Error{(summary.error_rows === 1 ? '' : 's')} Detected:</strong> Review the error breakdown below to fix duplicate IDs, missing required values, or invalid dates.
            </Alert>
          )}

          {/* Error Table */}
          {summary.errors && summary.errors.length > 0 && (
            <Box>
              <Typography variant="overline" color="var(--cf-text-muted)" fontWeight={700} letterSpacing="0.08em" display="block" mb={1.5}>
                Validation Error Details ({summary.errors.length})
              </Typography>

              <TableContainer
                component={Paper}
                sx={{
                  bgcolor: 'rgba(16, 19, 26, 0.7)',
                  backgroundImage: 'none',
                  borderRadius: '12px',
                  border: '1px solid var(--cf-border)',
                  maxHeight: 360,
                }}
              >
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ bgcolor: 'rgba(8, 9, 13, 0.9)', color: 'var(--cf-text-muted)', fontWeight: 700, width: 70 }}>
                        Row #
                      </TableCell>
                      <TableCell sx={{ bgcolor: 'rgba(8, 9, 13, 0.9)', color: 'var(--cf-text-muted)', fontWeight: 700, width: 140 }}>
                        Column / Field
                      </TableCell>
                      <TableCell sx={{ bgcolor: 'rgba(8, 9, 13, 0.9)', color: 'var(--cf-text-muted)', fontWeight: 700, width: 120 }}>
                        Error Code
                      </TableCell>
                      <TableCell sx={{ bgcolor: 'rgba(8, 9, 13, 0.9)', color: 'var(--cf-text-muted)', fontWeight: 700 }}>
                        Error Description
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {summary.errors.map((err, idx) => (
                      <TableRow key={idx} sx={{ '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.05)' } }}>
                        <TableCell sx={{ color: '#F87171', fontWeight: 700, borderBottom: '1px solid var(--cf-border)' }}>
                          {err.row === 0 ? 'Global' : err.row}
                        </TableCell>
                        <TableCell sx={{ color: '#E2E8F0', borderBottom: '1px solid var(--cf-border)' }}>
                          <code className="text-cyan-300 bg-slate-900/60 px-1 py-0.5 rounded">{err.column}</code>
                        </TableCell>
                        <TableCell sx={{ borderBottom: '1px solid var(--cf-border)' }}>
                          <CFBadge variant="danger" size="sm" label={err.code} />
                        </TableCell>
                        <TableCell sx={{ color: '#CBD5E1', borderBottom: '1px solid var(--cf-border)' }}>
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
        <CFCard className="p-10 text-center border-dashed">
          <PlayArrowIcon sx={{ fontSize: 44, color: 'var(--cf-accent-primary)', mb: 1 }} />
          <Typography variant="h6" fontWeight={700} color="white" gutterBottom>
            Validation Not Run Yet
          </Typography>
          <Typography variant="body2" color="var(--cf-text-muted)" maxWidth={420} mx="auto" mb={2.5}>
            Click "Run Validation" to verify all {dataset.row_count} records against required name fields, duplicate IDs, and date constraints.
          </Typography>
          <CFButton
            variant="primary"
            onClick={handleRunValidation}
            loading={isValidating}
            disabled={isValidating}
          >
            Run Validation
          </CFButton>
        </CFCard>
      )}
    </Box>
  );
};
