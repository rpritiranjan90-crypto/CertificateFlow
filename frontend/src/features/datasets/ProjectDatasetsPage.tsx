import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  IconButton,
  CircularProgress,
  Alert,
  Tooltip,
  Tabs,
  Tab,
  Drawer,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import TableViewIcon from '@mui/icons-material/TableView';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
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

import { ProjectTabBar } from '../../components/layout/ProjectTabBar';
import { CFCard } from '../../components/ui/CFCard';
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';
import { CFEmptyState } from '../../components/ui/CFEmptyState';
import { CFSkeleton } from '../../components/ui/CFSkeleton';
import { UploadDatasetDialog } from './UploadDatasetDialog';
import { DatasetPreview } from './DatasetPreview';
import { ColumnMapping } from './ColumnMapping';
import { ValidationResults } from './ValidationResults';

export const ProjectDatasetsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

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

  const getStatusBadge = (status: DatasetStatus) => {
    switch (status) {
      case 'validated':
        return <CFBadge variant="success" dot label="Validated" />;
      case 'error':
        return <CFBadge variant="danger" dot label="Errors Detected" />;
      case 'mapped':
        return <CFBadge variant="info" label="Mapped" />;
      case 'uploaded':
      default:
        return <CFBadge variant="warning" label="Uploaded" />;
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'var(--cf-bg)', color: 'var(--cf-text-primary)', py: 4, px: { xs: 2, sm: 4, md: 6 } }}>
      {/* Tab Navigation */}
      {projectId && (
        <ProjectTabBar
          projectId={projectId}
          currentTab="datasets"
          projectName={project?.name}
        />
      )}

      {/* Page Header */}
      <Box
        display="flex"
        flexDirection={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={2}
        mb={4}
        pb={3}
        sx={{ borderBottom: '1px solid var(--cf-border)' }}
      >
        <Box>
          <Box display="flex" alignItems="center" gap={1.5}>
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.6)]" />
            <Typography variant="h4" fontWeight={800} sx={{ color: 'white', letterSpacing: '-0.02em' }}>
              Recipient Datasets
            </Typography>
          </Box>
          <Typography variant="body2" color="var(--cf-text-muted)" mt={0.5}>
            Upload spreadsheets (CSV/XLSX), map columns to certificate template fields, and validate data for{' '}
            <span style={{ color: '#E2E8F0', fontWeight: 600 }}>{project?.name || 'this project'}</span>.
          </Typography>
        </Box>

        <Box display="flex" gap={1.5}>
          <Tooltip title="Refresh dataset list">
            <IconButton
              onClick={loadData}
              disabled={isLoading}
              sx={{
                color: 'var(--cf-text-muted)',
                bgcolor: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--cf-border)',
                borderRadius: '10px',
                '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.08)' },
              }}
            >
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <CFButton
            variant="primary"
            startIcon={<UploadFileIcon />}
            onClick={() => setIsUploadOpen(true)}
          >
            Upload Dataset
          </CFButton>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert
          severity="error"
          sx={{
            mb: 4,
            bgcolor: 'rgba(239, 68, 68, 0.1)',
            color: '#FCA5A5',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
          }}
          action={
            <Button color="inherit" size="small" onClick={loadData}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <Grid container spacing={3}>
          {[1, 2, 3].map((n) => (
            <Grid item xs={12} sm={6} lg={4} key={n}>
              <CFCard className="p-5 flex flex-col gap-4">
                <CFSkeleton height={28} width="70%" />
                <CFSkeleton height={16} width="40%" />
                <div className="grid grid-cols-3 gap-2 my-2">
                  <CFSkeleton height={48} />
                  <CFSkeleton height={48} />
                  <CFSkeleton height={48} />
                </div>
                <CFSkeleton height={36} width="100%" />
              </CFCard>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Empty State */}
      {!isLoading && datasets.length === 0 && (
        <CFCard className="p-10 text-center max-w-2xl mx-auto my-8">
          <CFEmptyState
            icon={<TableViewIcon sx={{ fontSize: 44 }} />}
            title="No Datasets Uploaded Yet"
            description="Upload an Excel (.xlsx) or CSV file containing your recipients list. You'll be able to preview rows, map column headers, and run integrity validations."
            actionLabel="Upload First Dataset"
            onAction={() => setIsUploadOpen(true)}
          />
        </CFCard>
      )}

      {/* Dataset Cards Grid */}
      {!isLoading && datasets.length > 0 && (
        <Grid container spacing={3}>
          {datasets.map((dataset) => {
            const validRows = dataset.validation_summary?.valid_rows ?? (dataset.status === 'validated' ? dataset.row_count : 0);
            const errorRows = dataset.validation_summary?.error_rows ?? (dataset.status === 'error' ? dataset.validation_summary?.errors?.length || 0 : 0);

            return (
              <Grid item xs={12} sm={6} lg={4} key={dataset.id}>
                <CFCard
                  enableTilt
                  className="h-full flex flex-col justify-between p-5 relative group"
                >
                  <div>
                    {/* Header */}
                    <div className="flex justify-between items-start mb-3">
                      <div className="max-w-[70%]">
                        <Typography variant="h6" fontWeight={700} noWrap title={dataset.name} sx={{ color: 'white' }}>
                          {dataset.name}
                        </Typography>
                        <Typography variant="caption" color="var(--cf-text-muted)" display="block" noWrap title={dataset.original_filename}>
                          {dataset.original_filename} ({dataset.file_type.toUpperCase()})
                        </Typography>
                      </div>
                      <div>
                        {getStatusBadge(dataset.status)}
                      </div>
                    </div>

                    {/* Dataset Quick Stats Box */}
                    <div className="grid grid-cols-3 gap-2 my-4 p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-center">
                      <div>
                        <span className="text-[11px] text-slate-400 font-medium block">Total Rows</span>
                        <span className="text-sm font-bold text-white">
                          {dataset.row_count.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-emerald-400 font-medium block">Valid</span>
                        <span className="text-sm font-bold text-emerald-400">
                          {dataset.validation_summary ? validRows.toLocaleString() : '—'}
                        </span>
                      </div>
                      <div>
                        <span className={`text-[11px] font-medium block ${errorRows > 0 ? 'text-red-400' : 'text-slate-400'}`}>
                          Errors
                        </span>
                        <span className={`text-sm font-bold ${errorRows > 0 ? 'text-red-400' : 'text-slate-500'}`}>
                          {dataset.validation_summary ? errorRows.toLocaleString() : '—'}
                        </span>
                      </div>
                    </div>

                    {/* Columns info */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2">
                      <TableViewIcon sx={{ fontSize: 16, color: 'var(--cf-accent-primary)' }} />
                      <span>{dataset.headers?.length || dataset.column_count || 0} columns detected</span>
                    </div>

                    <span className="text-[11px] text-slate-500 block mb-4">
                      Uploaded {new Date(dataset.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                    <CFButton
                      variant="glass"
                      size="sm"
                      startIcon={<TableViewIcon fontSize="small" />}
                      onClick={() => handleOpenDetail(dataset, 'preview')}
                    >
                      Inspect Dataset
                    </CFButton>

                    <Tooltip title="Delete Dataset">
                      <IconButton
                        size="small"
                        onClick={() => setDatasetToDelete(dataset)}
                        sx={{
                          color: '#EF4444',
                          bgcolor: 'rgba(239, 68, 68, 0.08)',
                          border: '1px solid rgba(239, 68, 68, 0.2)',
                          '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.2)' },
                        }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </div>
                </CFCard>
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
            bgcolor: '#0B0F19',
            backgroundImage: 'radial-gradient(ellipse at 100% 0%, rgba(99, 102, 241, 0.08) 0%, transparent 60%)',
            color: 'white',
            borderLeft: '1px solid var(--cf-border)',
            p: 3,
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {selectedDataset && (
          <Box display="flex" flexDirection="column" height="100%">
            {/* Drawer Header */}
            <Box display="flex" justifyContent="space-between" alignItems="center" pb={2} borderBottom="1px solid var(--cf-border)">
              <Box>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Typography variant="h5" fontWeight={700}>
                    {selectedDataset.name}
                  </Typography>
                  {getStatusBadge(selectedDataset.status)}
                </Stack>
                <Typography variant="caption" color="var(--cf-text-muted)" mt={0.5} display="block">
                  {selectedDataset.original_filename} • {selectedDataset.row_count.toLocaleString()} rows • {selectedDataset.headers?.length || selectedDataset.column_count} headers
                </Typography>
              </Box>

              <IconButton
                onClick={() => setSelectedDataset(null)}
                sx={{
                  color: 'var(--cf-text-muted)',
                  border: '1px solid var(--cf-border)',
                  bgcolor: 'rgba(255,255,255,0.03)',
                  '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.08)' },
                }}
              >
                <CloseIcon />
              </IconButton>
            </Box>

            {/* Inspection Tabs */}
            <Box sx={{ borderBottom: '1px solid var(--cf-border)', my: 2 }}>
              <Tabs
                value={drawerTab}
                onChange={(_e, val) => setDrawerTab(val)}
                textColor="inherit"
                TabIndicatorProps={{
                  sx: {
                    bgcolor: 'var(--cf-accent-primary)',
                    height: 3,
                    borderRadius: '3px 3px 0 0',
                    boxShadow: '0 0 12px var(--cf-accent-primary)',
                  },
                }}
              >
                <Tab
                  value="preview"
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <ViewListIcon fontSize="small" />
                      <span>Data Preview</span>
                    </Box>
                  }
                  sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    color: 'var(--cf-text-muted)',
                    '&.Mui-selected': { color: 'var(--cf-accent-primary)' },
                  }}
                />
                <Tab
                  value="mapping"
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <AutoFixHighIcon fontSize="small" />
                      <span>Column Mapping</span>
                    </Box>
                  }
                  sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    color: 'var(--cf-text-muted)',
                    '&.Mui-selected': { color: 'var(--cf-accent-primary)' },
                  }}
                />
                <Tab
                  value="validation"
                  label={
                    <Box display="flex" alignItems="center" gap={1}>
                      <RuleIcon fontSize="small" />
                      <span>Validation Results</span>
                      {selectedDataset.validation_summary && selectedDataset.validation_summary.error_rows > 0 && (
                        <CFBadge variant="danger" size="sm" label={String(selectedDataset.validation_summary.error_rows)} />
                      )}
                    </Box>
                  }
                  sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    color: 'var(--cf-text-muted)',
                    '&.Mui-selected': { color: 'var(--cf-accent-primary)' },
                  }}
                />
              </Tabs>
            </Box>

            {/* Tab Panels */}
            <Box sx={{ flexGrow: 1, overflowY: 'auto', pr: 1 }}>
              {isLoadingDetail ? (
                <Box display="flex" justifyContent="center" alignItems="center" height="50vh" flexDirection="column" gap={2}>
                  <CircularProgress size={36} sx={{ color: 'var(--cf-accent-primary)' }} />
                  <Typography variant="body2" color="var(--cf-text-muted)">Loading dataset schema...</Typography>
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
            bgcolor: '#10131A',
            borderRadius: '16px',
            border: '1px solid var(--cf-border)',
            color: 'white',
            backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(239, 68, 68, 0.1) 0%, transparent 70%)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Recipient Dataset</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: 'var(--cf-text-muted)' }}>
            Are you sure you want to delete <strong style={{ color: 'white' }}>{datasetToDelete?.name}</strong>?
            This will permanently remove the uploaded spreadsheet and all stored row records.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <CFButton
            variant="ghost"
            onClick={() => setDatasetToDelete(null)}
            disabled={isDeleting}
          >
            Cancel
          </CFButton>
          <CFButton
            variant="danger"
            onClick={handleDeleteConfirm}
            loading={isDeleting}
          >
            Delete Permanently
          </CFButton>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
export default ProjectDatasetsPage;
