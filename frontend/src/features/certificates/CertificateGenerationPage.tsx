import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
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
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import LayersIcon from '@mui/icons-material/Layers';
import StorageIcon from '@mui/icons-material/Storage';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import EmailIcon from '@mui/icons-material/Email';
import AnalyticsIcon from '@mui/icons-material/BarChart';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import RefreshIcon from '@mui/icons-material/Refresh';

import { Certificate, GenerationJob, CertificateFormat } from '../../types/certificate';
import { Project } from '../../types/project';
import { Template } from '../../types/template';
import { Dataset } from '../../types/dataset';
import { getProject } from '../../services/projectService';
import { listTemplates } from '../../services/templateService';
import { listDatasets } from '../../services/datasetService';
import {
  generateCertificates,
  listCertificates,
  downloadCertificateFile,
  downloadJobZipArchive,
  deleteCertificate,
} from '../../services/certificateService';

import { GenerationDialog } from './GenerationDialog';
import { GenerationProgress } from './GenerationProgress';
import { CertificateList } from './CertificateList';
import { CertificatePreview } from './CertificatePreview';
import { CertificateVerificationPanel } from '../verification/CertificateVerificationPanel';
import { VerificationHistoryModal } from '../verification/VerificationHistoryModal';

export const CertificateGenerationPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [totalCertificates, setTotalCertificates] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isListLoading, setIsListLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active Job State
  const [activeJob, setActiveJob] = useState<GenerationJob | null>(null);

  // Modal States
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [verificationCert, setVerificationCert] = useState<Certificate | null>(null);
  const [historyCert, setHistoryCert] = useState<Certificate | null>(null);
  const [certToDelete, setCertToDelete] = useState<Certificate | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadBaseData = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      setError(null);
      const [projData, tmplData, dsData] = await Promise.all([
        getProject(projectId),
        listTemplates(projectId),
        listDatasets(projectId),
      ]);
      setProject(projData);
      setTemplates(tmplData.templates);
      setDatasets(dsData.datasets);
    } catch (err: any) {
      setError(err.message || 'Failed to load project details.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const loadCertificates = useCallback(async (p: number, s: string, sf: string) => {
    if (!projectId) return;
    try {
      setIsListLoading(true);
      const data = await listCertificates(projectId, p, pageSize, sf || undefined, s || undefined);
      setCertificates(data.certificates);
      setTotalCertificates(data.total);
    } catch (err: any) {
      setError(err.message || 'Failed to load certificates list.');
    } finally {
      setIsListLoading(false);
    }
  }, [projectId, pageSize]);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    loadCertificates(page, search, statusFilter);
  }, [loadCertificates, page, search, statusFilter]);

  const handleStartGeneration = async (
    templateId: string,
    datasetId: string,
    format: CertificateFormat
  ) => {
    if (!projectId) return;
    const job = await generateCertificates(projectId, {
      template_id: templateId,
      dataset_id: datasetId,
      output_format: format,
    });
    setActiveJob(job);
    setPage(1);
    loadCertificates(1, search, statusFilter);
  };

  const handleDownloadSingle = async (cert: Certificate) => {
    if (!projectId) return;
    try {
      await downloadCertificateFile(
        projectId,
        cert.id,
        `${cert.certificate_id}.${cert.output_format}`
      );
    } catch (err: any) {
      setError(err.message || 'Failed to download certificate.');
    }
  };

  const handleDownloadActiveZip = async () => {
    if (!projectId || !activeJob) return;
    try {
      await downloadJobZipArchive(projectId, activeJob.id);
    } catch (err: any) {
      setError(err.message || 'Failed to download ZIP archive.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!projectId || !certToDelete) return;
    try {
      setIsDeleting(true);
      await deleteCertificate(projectId, certToDelete.id);
      setCertificates((prev) => prev.filter((c) => c.id !== certToDelete.id));
      setTotalCertificates((prev) => Math.max(0, prev - 1));
      setCertToDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete certificate.');
    } finally {
      setIsDeleting(false);
    }
  };

  const generatedCount = certificates.filter((c) => c.status === 'generated').length;
  const failedCount = certificates.filter((c) => c.status === 'failed').length;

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
            Certificates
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
          value={2}
          onChange={(_e, val) => {
            if (val === 0) navigate(`/projects/${projectId}/templates`);
            if (val === 1) navigate(`/projects/${projectId}/datasets`);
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
            Generated Certificates
          </Typography>
          <Typography variant="body1" color="#94A3B8" mt={0.5}>
            Generate, preview, and download bulk PDF/PNG certificate batches for{' '}
            <span style={{ color: '#E2E8F0', fontWeight: 600 }}>{project?.name || 'this project'}</span>.
          </Typography>
        </Box>

        <Box display="flex" gap={1.5}>
          <Tooltip title="Refresh certificate list">
            <IconButton
              onClick={() => loadCertificates(page, search, statusFilter)}
              disabled={isListLoading}
              sx={{ color: '#94A3B8', border: '1px solid #334155', '&:hover': { color: 'white', bgcolor: '#1E293B' } }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>

          <Button
            variant="contained"
            startIcon={<AutoAwesomeIcon />}
            onClick={() => setIsGenerateOpen(true)}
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
            Generate Certificates
          </Button>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 4, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', border: '1px solid #7F1D1D' }}
          action={
            <Button color="inherit" size="small" onClick={() => loadCertificates(page, search, statusFilter)}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {isLoading && (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="30vh" flexDirection="column" gap={2}>
          <CircularProgress size={44} sx={{ color: '#6366F1' }} />
          <Typography color="#94A3B8">Loading project certificates...</Typography>
        </Box>
      )}

      {/* Active Generation Banner */}
      {activeJob && (
        <GenerationProgress
          job={activeJob}
          onDownloadZip={handleDownloadActiveZip}
          onDismiss={() => setActiveJob(null)}
        />
      )}

      {/* Quick Stats Grid */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: '#131C2E', borderRadius: 3, border: '1px solid #1E293B' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" color="#94A3B8" fontWeight={600} textTransform="uppercase">
                Total Certificates
              </Typography>
              <Typography variant="h4" fontWeight={800} color="white" mt={0.5}>
                {totalCertificates.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: '#131C2E', borderRadius: 3, border: '1px solid #1E293B' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" color="#94A3B8" fontWeight={600} textTransform="uppercase">
                Successfully Generated
              </Typography>
              <Typography variant="h4" fontWeight={800} color="#10B981" mt={0.5}>
                {generatedCount.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: '#131C2E', borderRadius: 3, border: '1px solid #1E293B' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="caption" color="#94A3B8" fontWeight={600} textTransform="uppercase">
                Failed Outputs
              </Typography>
              <Typography variant="h4" fontWeight={800} color={failedCount > 0 ? '#EF4444' : '#64748B'} mt={0.5}>
                {failedCount.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Certificates List Component */}
      <CertificateList
        certificates={certificates}
        total={totalCertificates}
        page={page}
        pageSize={pageSize}
        loading={isListLoading}
        search={search}
        statusFilter={statusFilter}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onPageChange={(p) => setPage(p)}
        onPreview={(cert) => setPreviewCert(cert)}
        onDownload={(cert) => handleDownloadSingle(cert)}
        onDelete={(cert) => setCertToDelete(cert)}
        onVerify={(cert) => setVerificationCert(cert)}
      />

      {/* Generation Dialog */}
      <GenerationDialog
        open={isGenerateOpen}
        templates={templates}
        datasets={datasets}
        onClose={() => setIsGenerateOpen(false)}
        onSubmit={handleStartGeneration}
      />

      {/* Preview Modal */}
      {projectId && (
        <CertificatePreview
          open={Boolean(previewCert)}
          projectId={projectId}
          certificate={previewCert}
          onClose={() => setPreviewCert(null)}
        />
      )}

      {/* Verification Panel */}
      {projectId && (
        <CertificateVerificationPanel
          open={Boolean(verificationCert)}
          certificate={verificationCert}
          projectId={projectId}
          onClose={() => setVerificationCert(null)}
          onCertificateUpdated={(updated) => {
            setCertificates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            if (verificationCert?.id === updated.id) {
              setVerificationCert(updated);
            }
          }}
          onOpenHistory={(cert) => {
            setHistoryCert(cert);
          }}
        />
      )}

      {/* Verification History Modal */}
      {projectId && (
        <VerificationHistoryModal
          open={Boolean(historyCert)}
          certificate={historyCert}
          projectId={projectId}
          onClose={() => setHistoryCert(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(certToDelete)}
        onClose={() => !isDeleting && setCertToDelete(null)}
        PaperProps={{
          sx: {
            bgcolor: '#1E293B',
            borderRadius: 3,
            border: '1px solid #334155',
            color: 'white',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Certificate Record</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: '#94A3B8' }}>
            Are you sure you want to delete certificate <strong style={{ color: 'white' }}>{certToDelete?.certificate_id}</strong> for <strong style={{ color: 'white' }}>{certToDelete?.recipient_name}</strong>?
            This will permanently remove the generated file from disk.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setCertToDelete(null)} disabled={isDeleting} sx={{ color: '#94A3B8' }}>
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
export default CertificateGenerationPage;
