import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  IconButton,
  Alert,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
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

import { ProjectTabBar } from '../../components/layout/ProjectTabBar';
import { CFCard } from '../../components/ui/CFCard';
import { CFButton } from '../../components/ui/CFButton';
import { CFSkeleton } from '../../components/ui/CFSkeleton';
import { GenerationDialog } from './GenerationDialog';
import { GenerationProgress } from './GenerationProgress';
import { CertificateList } from './CertificateList';
import { CertificatePreview } from './CertificatePreview';
import { CertificateVerificationPanel } from '../verification/CertificateVerificationPanel';
import { VerificationHistoryModal } from '../verification/VerificationHistoryModal';

export const CertificateGenerationPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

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
    <Box sx={{ minHeight: '100vh', bgcolor: 'var(--cf-bg)', color: 'var(--cf-text-primary)', py: 4, px: { xs: 2, sm: 4, md: 6 } }}>
      {/* Project Navigation Tabs */}
      {projectId && (
        <ProjectTabBar
          projectId={projectId}
          currentTab="certificates"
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
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
            <Typography variant="h4" fontWeight={800} sx={{ color: 'white', letterSpacing: '-0.02em' }}>
              Generated Certificates
            </Typography>
          </Box>
          <Typography variant="body2" color="var(--cf-text-muted)" mt={0.5}>
            Generate, preview, and download bulk PDF/PNG certificate batches for{' '}
            <span style={{ color: '#E2E8F0', fontWeight: 600 }}>{project?.name || 'this project'}</span>.
          </Typography>
        </Box>

        <Box display="flex" gap={1.5}>
          <Tooltip title="Refresh certificate list">
            <IconButton
              onClick={() => loadCertificates(page, search, statusFilter)}
              disabled={isListLoading}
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
            startIcon={<AutoAwesomeIcon />}
            onClick={() => setIsGenerateOpen(true)}
          >
            Generate Certificates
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
            <CFButton
              variant="ghost"
              size="sm"
              onClick={() => loadCertificates(page, search, statusFilter)}
            >
              Retry
            </CFButton>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <Grid container spacing={3} mb={4}>
          {[1, 2, 3].map((n) => (
            <Grid item xs={12} sm={4} key={n}>
              <CFCard className="p-4">
                <CFSkeleton height={20} width="50%" />
                <CFSkeleton height={40} width="80%" className="mt-2" />
              </CFCard>
            </Grid>
          ))}
        </Grid>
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
      {!isLoading && (
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={4}>
            <CFCard className="p-4">
              <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase" letterSpacing="0.05em">
                Total Certificates
              </Typography>
              <Typography variant="h4" fontWeight={800} color="white" mt={0.5}>
                {totalCertificates.toLocaleString()}
              </Typography>
            </CFCard>
          </Grid>
          <Grid item xs={12} sm={4}>
            <CFCard className="p-4 border-emerald-500/30 bg-emerald-950/10">
              <Typography variant="caption" color="#34D399" fontWeight={700} textTransform="uppercase" letterSpacing="0.05em">
                Successfully Generated
              </Typography>
              <Typography variant="h4" fontWeight={800} color="#34D399" mt={0.5}>
                {generatedCount.toLocaleString()}
              </Typography>
            </CFCard>
          </Grid>
          <Grid item xs={12} sm={4}>
            <CFCard className={`p-4 ${failedCount > 0 ? 'border-red-500/30 bg-red-950/10' : ''}`}>
              <Typography
                variant="caption"
                color={failedCount > 0 ? '#F87171' : 'var(--cf-text-muted)'}
                fontWeight={700}
                textTransform="uppercase"
                letterSpacing="0.05em"
              >
                Failed Outputs
              </Typography>
              <Typography
                variant="h4"
                fontWeight={800}
                color={failedCount > 0 ? '#EF4444' : 'var(--cf-text-muted)'}
                mt={0.5}
              >
                {failedCount.toLocaleString()}
              </Typography>
            </CFCard>
          </Grid>
        </Grid>
      )}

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
            bgcolor: '#10131A',
            borderRadius: '16px',
            border: '1px solid var(--cf-border)',
            color: 'white',
            backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(239, 68, 68, 0.1) 0%, transparent 70%)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Certificate Record</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: 'var(--cf-text-muted)' }}>
            Are you sure you want to delete certificate <strong style={{ color: 'white' }}>{certToDelete?.certificate_id}</strong> for <strong style={{ color: 'white' }}>{certToDelete?.recipient_name}</strong>?
            This will permanently remove the generated file from disk.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <CFButton
            variant="ghost"
            onClick={() => setCertToDelete(null)}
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
export default CertificateGenerationPage;
