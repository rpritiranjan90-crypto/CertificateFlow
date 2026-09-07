import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  IconButton,
  CircularProgress,
  Alert,
  Breadcrumbs,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Tooltip,
  Tabs,
  Tab,
  Drawer,
  Stack,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import TableViewIcon from '@mui/icons-material/TableView';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import RefreshIcon from '@mui/icons-material/Refresh';
import LayersIcon from '@mui/icons-material/Layers';
import StorageIcon from '@mui/icons-material/Storage';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import EmailIcon from '@mui/icons-material/Email';
import AnalyticsIcon from '@mui/icons-material/BarChart';
import CloseIcon from '@mui/icons-material/Close';

import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import RuleIcon from '@mui/icons-material/Rule';
import ViewListIcon from '@mui/icons-material/ViewList';

import { Dataset, DatasetStatus } from '../../types/dataset';
import { Project } from '../../types/project';
import { Template } from '../../types/template';
import { getProject } from '../../services/projectService';
import { listTemplates } from '../../services/templateService';
import {
  listDatasets,
  getDataset,
  uploadDataset,
  deleteDataset,
} from '../../services/datasetService';

import { UploadDatasetDialog } from './UploadDatasetDialog';
import { DatasetPreview } from './DatasetPreview';
import { ColumnMapping } from './ColumnMapping';
import { ValidationResults } from './ValidationResults';

export const ProjectDatasetsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog & Modal states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [datasetToDelete, setDatasetToDelete] = useState<Dataset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Inspection Drawer states
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [drawerTab, setDrawerTab] = useState<'preview' | 'mapping' | 'validation'>('preview');
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const loadData = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      setError(null);
      const [projData, datasetListData, templateListData] = await Promise.all([
        getProject(projectId),
        listDatasets(projectId),
        listTemplates(projectId),
      ]);
      setProject(projData);
      setDatasets(datasetListData.datasets);
      setTemplates(templateListData.templates);
    } catch (err: any) {
      setError(err.message || 'Failed to load project datasets.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenDetail = async (dataset: Dataset, initialTab: 'preview' | 'mapping' | 'validation' = 'preview') => {
    if (!projectId) return;
    setSelectedDataset(dataset);
    setDrawerTab(initialTab);
    try {
      setIsLoadingDetail(true);
      const refreshed = await getDataset(projectId, dataset.id);
      setSelectedDataset(refreshed);
    } catch (err: any) {
      setError(err.message || 'Failed to load dataset details.');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleUploadSubmit = async (file: File, name?: string, templateId?: string) => {
    if (!projectId) return;
    const newDataset = await uploadDataset(projectId, file, name, templateId);
    setDatasets((prev) => [newDataset, ...prev]);
    setIsUploadOpen(false);
    handleOpenDetail(newDataset, 'mapping');
  };

  const handleDatasetUpdated = (updatedDataset: Dataset) => {
    setSelectedDataset(updatedDataset);
    setDatasets((prev) => prev.map((d) => (d.id === updatedDataset.id ? updatedDataset : d)));
  };

  const handleDeleteConfirm = async () => {
    if (!projectId || !datasetToDelete) return;
    try {
      setIsDeleting(true);
      await deleteDataset(projectId, datasetToDelete.id);
      setDatasets((prev) => prev.filter((d) => d.id !== datasetToDelete.id));
      if (selectedDataset?.id === datasetToDelete.id) {
        setSelectedDataset(null);
      }
      setDatasetToDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete dataset.');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusColor = (status: DatasetStatus) => {
    switch (status) {
      case 'validated':
        return { bg: 'rgba(16, 185, 129, 0.15)', text: '#34D399', border: '#059669', label: 'VALIDATED' };
      case 'error':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: '#F87171', border: '#DC2626', label: 'ERRORS FOUND' };
      case 'mapped':
        return { bg: 'rgba(59, 130, 246, 0.15)', text: '#60A5FA', border: '#2563EB', label: 'MAPPED' };
      case 'uploaded':
      default:
        return { bg: 'rgba(245, 158, 11, 0.15)', text: '#FBBF24', border: '#D97706', label: 'UPLOADED' };
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#0B0F19', color: '#F1F5F9', py: 4, px: { xs: 2, sm: 4, md: 6 } }}>
      {/* Breadcrumb Navigation */}
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Breadcrumbs
          separator={<NavigateNextIcon fontSize="small" sx={{ color: '#475569' }} />}
          aria-label="breadcrumb"
        >
          <Link
            to="/dashboard"
            style={{ color: '#94A3B8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            Dashboard
          </Link>
          <Typography color="#CBD5E1" fontWeight={500}>
            {project?.name || 'Project'}
          </Typography>
          <Typography color="#6366F1" fontWeight={600}>
            Datasets
          </Typography>
        </Breadcrumbs>

        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/dashboard')}
          sx={{
            color: '#94A3B8',
            textTransform: 'none',
            '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.05)' },
          }}
        >
          Back to Projects
        </Button>
      </Box>

      {/* Project Navigation Tabs */}
      <Box sx={{ borderBottom: '1px solid #1E293B', mb: 3 }}>
        <Tabs
          value={1}
          onChange={(_e, val) => {
            if (val === 0) navigate(`/projects/${projectId}/templates`);
            if (val === 2) navigate(`/projects/${projectId}/certificates`);
            if (val === 3) navigate(`/projects/${projectId}/email-campaigns`);
            if (val === 4) navigate(`/projects/${projectId}/analytics`);
          }}
          textColor="inherit"
          TabIndicatorProps={{ sx: { bgcolor: '#6366F1', height: 3, borderRadius: '3px 3px 0 0' } }}
        >
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <LayersIcon fontSize="small" />
                <span>Templates</span>
              </Box>
            }
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              color: '#94A3B8',
              '&.Mui-selected': { color: '#6366F1' },
            }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <StorageIcon fontSize="small" />
                <span>Datasets & Validation</span>
              </Box>
            }
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              color: '#94A3B8',
              '&.Mui-selected': { color: '#6366F1' },
            }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <WorkspacePremiumIcon fontSize="small" />
                <span>Certificates</span>
              </Box>
            }
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              color: '#94A3B8',
              '&.Mui-selected': { color: '#6366F1' },
            }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <EmailIcon fontSize="small" />
                <span>Email Campaigns</span>
              </Box>
            }
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              color: '#94A3B8',
              '&.Mui-selected': { color: '#6366F1' },
            }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <AnalyticsIcon fontSize="small" />
                <span>Analytics</span>
              </Box>
            }
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              color: '#94A3B8',
              '&.Mui-selected': { color: '#6366F1' },
            }}
          />
        </Tabs>
      </Box>

      {/* Page Header */}
      <Box
        display="flex"
        flexDirection={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={2}
        mb={4}
        pb={3}
        sx={{ borderBottom: '1px solid #1E293B' }}
      >
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ color: 'white', letterSpacing: '-0.02em' }}>
            Recipient Datasets
          </Typography>
          <Typography variant="body1" color="#94A3B8" mt={0.5}>
            Upload spreadsheets (CSV/XLSX), map columns to certificate fields, and validate data for{' '}
            <span style={{ color: '#E2E8F0', fontWeight: 600 }}>{project?.name || 'this project'}</span>.
          </Typography>
        </Box>

        <Box display="flex" gap={1.5}>
          <Tooltip title="Refresh list">
            <IconButton
              onClick={loadData}
              disabled={isLoading}
              sx={{ color: '#94A3B8', border: '1px solid #334155', '&:hover': { color: 'white', bgcolor: '#1E293B' } }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<UploadFileIcon />}
            onClick={() => setIsUploadOpen(true)}
            sx={{
              bgcolor: '#6366F1',
              fontWeight: 600,
              textTransform: 'none',
              px: 2.5,
              py: 1,
              borderRadius: 2,
              boxShadow: '0 4px 14px 0 rgba(99, 102, 241, 0.39)',
              '&:hover': { bgcolor: '#4F46E5' },
            }}
          >
            Upload Dataset
          </Button>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 4, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', border: '1px solid #7F1D1D' }}
          action={
            <Button color="inherit" size="small" onClick={loadData}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {isLoading && (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="40vh" flexDirection="column" gap={2}>
          <CircularProgress size={44} sx={{ color: '#6366F1' }} />
          <Typography color="#94A3B8">Loading recipient datasets...</Typography>
        </Box>
      )}

      {/* Empty State */}
      {!isLoading && datasets.length === 0 && (
        <Box
          sx={{
            py: 10,
            px: 4,
            textAlign: 'center',
            bgcolor: '#131C2E',
            borderRadius: 4,
            border: '1px dashed #334155',
            maxWidth: 600,
            mx: 'auto',
            mt: 4,
          }}
        >
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              bgcolor: 'rgba(99, 102, 241, 0.1)',
              color: '#6366F1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <TableViewIcon sx={{ fontSize: 32 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} color="white" gutterBottom>
            No Datasets Uploaded Yet
          </Typography>
          <Typography variant="body2" color="#94A3B8" mb={3} maxWidth={420} mx="auto">
            Upload an Excel (.xlsx) or CSV file containing your recipients list. You'll be able to preview rows, map column headers, and run data validation.
          </Typography>
          <Button
            variant="contained"
            startIcon={<UploadFileIcon />}
            onClick={() => setIsUploadOpen(true)}
            sx={{
              bgcolor: '#6366F1',
              fontWeight: 600,
              textTransform: 'none',
              px: 3,
              py: 1.2,
              borderRadius: 2,
              '&:hover': { bgcolor: '#4F46E5' },
            }}
          >
            Upload First Dataset
          </Button>
        </Box>
      )}

      {/* Dataset Cards Grid */}
      {!isLoading && datasets.length > 0 && (
        <Grid container spacing={3}>
          {datasets.map((dataset) => {
            const statusStyle = getStatusColor(dataset.status);
            const validRows = dataset.validation_summary?.valid_rows ?? (dataset.status === 'validated' ? dataset.row_count : 0);
            const errorRows = dataset.validation_summary?.error_rows ?? (dataset.status === 'error' ? dataset.validation_summary?.errors?.length || 0 : 0);

            return (
              <Grid item xs={12} sm={6} lg={4} key={dataset.id}>
                <Card
                  sx={{
                    bgcolor: '#131C2E',
                    color: 'white',
                    borderRadius: 3,
                    border: '1px solid #1E293B',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      borderColor: '#4F46E5',
                      transform: 'translateY(-3px)',
                      boxShadow: '0 12px 24px -10px rgba(0,0,0,0.6)',
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, p: 3 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Box sx={{ maxWidth: '70%' }}>
                        <Typography variant="h6" fontWeight={700} noWrap title={dataset.name} color="white">
                          {dataset.name}
                        </Typography>
                        <Typography variant="caption" color="#94A3B8" display="block" noWrap title={dataset.original_filename}>
                          {dataset.original_filename} ({dataset.file_type.toUpperCase()})
                        </Typography>
                      </Box>
                      <Chip
                        label={statusStyle.label}
                        size="small"
                        sx={{
                          bgcolor: statusStyle.bg,
                          color: statusStyle.text,
                          border: `1px solid ${statusStyle.border}`,
                          fontWeight: 700,
                          fontSize: '0.65rem',
                        }}
                      />
                    </Box>

                    {/* Dataset Quick Stats */}
                    <Box
                      sx={{
                        bgcolor: '#0B0F19',
                        p: 1.5,
                        borderRadius: 2,
                        border: '1px solid #1E293B',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 1,
                        textAlign: 'center',
                        my: 2,
                      }}
                    >
                      <Box>
                        <Typography variant="caption" color="#64748B" display="block">
                          Total Rows
                        </Typography>
                        <Typography variant="body2" fontWeight={700} color="#F1F5F9">
                          {dataset.row_count.toLocaleString()}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="#64748B" display="block">
                          Valid
                        </Typography>
                        <Typography variant="body2" fontWeight={700} color="#10B981">
                          {dataset.validation_summary ? validRows.toLocaleString() : '—'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="#64748B" display="block">
                          Errors
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color={errorRows > 0 ? '#EF4444' : '#64748B'}
                        >
                          {dataset.validation_summary ? errorRows.toLocaleString() : '—'}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Columns info */}
                    <Box display="flex" alignItems="center" gap={1} color="#94A3B8">
                      <TableViewIcon sx={{ fontSize: 16, color: '#6366F1' }} />
                      <Typography variant="caption">
                        {dataset.headers?.length || dataset.column_count || 0} columns detected
                      </Typography>
                    </Box>

                    <Typography variant="caption" display="block" color="#64748B" mt={1.5}>
                      Uploaded {new Date(dataset.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Typography>
                  </CardContent>

                  {/* Card Actions */}
                  <CardActions sx={{ px: 3, pb: 3, pt: 0, justifyContent: 'space-between' }}>
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<TableViewIcon />}
                      onClick={() => handleOpenDetail(dataset, 'preview')}
                      sx={{
                        bgcolor: '#6366F1',
                        fontWeight: 600,
                        textTransform: 'none',
                        px: 2,
                        '&:hover': { bgcolor: '#4F46E5' },
                      }}
                    >
                      Inspect Dataset
                    </Button>

                    <Tooltip title="Delete Dataset">
                      <IconButton
                        size="small"
                        onClick={() => setDatasetToDelete(dataset)}
                        sx={{
                          color: '#EF4444',
                          bgcolor: 'rgba(239, 68, 68, 0.1)',
                          '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.2)' },
                        }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Upload Dataset Dialog */}
      <UploadDatasetDialog
        open={isUploadOpen}
        templates={templates}
        onClose={() => setIsUploadOpen(false)}
        onSubmit={handleUploadSubmit}
      />

      {/* Dataset Inspection Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(selectedDataset)}
        onClose={() => setSelectedDataset(null)}
        PaperProps={{
          sx: {
            width: { xs: '100%', md: '80vw', lg: '70vw', xl: '60vw' },
            bgcolor: '#0F172A',
            color: 'white',
            borderLeft: '1px solid #1E293B',
            p: 3,
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {selectedDataset && (
          <Box display="flex" flexDirection="column" height="100%">
            {/* Drawer Header */}
            <Box display="flex" justifyContent="space-between" alignItems="center" pb={2} borderBottom="1px solid #1E293B">
              <Box>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Typography variant="h5" fontWeight={700}>
                    {selectedDataset.name}
                  </Typography>
                  <Chip
                    label={getStatusColor(selectedDataset.status).label}
                    size="small"
                    sx={{
                      bgcolor: getStatusColor(selectedDataset.status).bg,
                      color: getStatusColor(selectedDataset.status).text,
                      border: `1px solid ${getStatusColor(selectedDataset.status).border}`,
                      fontWeight: 700,
                    }}
                  />
                </Stack>
                <Typography variant="caption" color="#94A3B8">
                  {selectedDataset.original_filename} • {selectedDataset.row_count.toLocaleString()} rows • {selectedDataset.headers?.length || selectedDataset.column_count} headers
                </Typography>
              </Box>

              <IconButton onClick={() => setSelectedDataset(null)} sx={{ color: '#94A3B8', '&:hover': { color: 'white' } }}>
                <CloseIcon />
              </IconButton>
            </Box>

            {/* Inspection Tabs */}
            <Box sx={{ borderBottom: '1px solid #1E293B', my: 2 }}>
              <Tabs
                value={drawerTab}
                onChange={(_e, val) => setDrawerTab(val)}
                textColor="inherit"
                TabIndicatorProps={{ sx: { bgcolor: '#6366F1' } }}
              >
                <Tab
                  value="preview"
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <ViewListIcon fontSize="small" />
                      <span>Data Preview</span>
                    </Box>
                  }
                  sx={{ textTransform: 'none', fontWeight: 600, color: '#94A3B8', '&.Mui-selected': { color: '#6366F1' } }}
                />
                <Tab
                  value="mapping"
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <AutoFixHighIcon fontSize="small" />
                      <span>Column Mapping</span>
                    </Box>
                  }
                  sx={{ textTransform: 'none', fontWeight: 600, color: '#94A3B8', '&.Mui-selected': { color: '#6366F1' } }}
                />
                <Tab
                  value="validation"
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <RuleIcon fontSize="small" />
                      <span>Validation Results</span>
                      {selectedDataset.validation_summary && selectedDataset.validation_summary.error_rows > 0 && (
                        <Chip
                          label={selectedDataset.validation_summary.error_rows}
                          size="small"
                          sx={{ height: 18, fontSize: '0.65rem', bgcolor: 'rgba(239, 68, 68, 0.2)', color: '#F87171' }}
                        />
                      )}
                    </Box>
                  }
                  sx={{ textTransform: 'none', fontWeight: 600, color: '#94A3B8', '&.Mui-selected': { color: '#6366F1' } }}
                />
              </Tabs>
            </Box>

            {/* Tab Panels */}
            <Box sx={{ flexGrow: 1, overflowY: 'auto', pr: 1 }}>
              {isLoadingDetail ? (
                <Box display="flex" justifyContent="center" alignItems="center" height="50vh">
                  <CircularProgress size={36} sx={{ color: '#6366F1' }} />
                </Box>
              ) : (
                <>
                  {drawerTab === 'preview' && projectId && (
                    <DatasetPreview
                      projectId={projectId}
                      datasetId={selectedDataset.id}
                    />
                  )}

                  {drawerTab === 'mapping' && projectId && (
                    <ColumnMapping
                      projectId={projectId}
                      dataset={selectedDataset}
                      templates={templates}
                      onMappingUpdated={handleDatasetUpdated}
                    />
                  )}

                  {drawerTab === 'validation' && projectId && (
                    <ValidationResults
                      projectId={projectId}
                      dataset={selectedDataset}
                      onValidationComplete={handleDatasetUpdated}
                    />
                  )}
                </>
              )}
            </Box>
          </Box>
        )}
      </Drawer>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(datasetToDelete)}
        onClose={() => !isDeleting && setDatasetToDelete(null)}
        PaperProps={{
          sx: {
            bgcolor: '#1E293B',
            borderRadius: 3,
            border: '1px solid #334155',
            color: 'white',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Recipient Dataset</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: '#94A3B8' }}>
            Are you sure you want to delete <strong style={{ color: 'white' }}>{datasetToDelete?.name}</strong>?
            This will permanently remove the uploaded spreadsheet and all stored row records.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={() => setDatasetToDelete(null)}
            disabled={isDeleting}
            sx={{ color: '#94A3B8' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            disabled={isDeleting}
            variant="contained"
            sx={{
              bgcolor: '#EF4444',
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': { bgcolor: '#DC2626' },
            }}
          >
            {isDeleting ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Delete Permanently'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
export default ProjectDatasetsPage;
