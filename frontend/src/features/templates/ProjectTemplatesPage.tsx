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
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DesignServicesIcon from '@mui/icons-material/DesignServices';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LayersIcon from '@mui/icons-material/Layers';
import AspectRatioIcon from '@mui/icons-material/AspectRatio';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import RefreshIcon from '@mui/icons-material/Refresh';
import StorageIcon from '@mui/icons-material/Storage';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import EmailIcon from '@mui/icons-material/Email';
import AnalyticsIcon from '@mui/icons-material/BarChart';

// ...

import { Template } from '../../types/template';
import { Project } from '../../types/project';
import { getProject } from '../../services/projectService';
import {
  listTemplates,
  createTemplate,
  deleteTemplate,
  fetchBackgroundBlobUrl,
} from '../../services/templateService';
import { CreateTemplateDialog } from './CreateTemplateDialog';

export const ProjectTemplatesPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<Template | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      setError(null);
      const [projData, tmplData] = await Promise.all([
        getProject(projectId),
        listTemplates(projectId),
      ]);
      setProject(projData);
      setTemplates(tmplData.templates);

      // Fetch thumbnails for templates with backgrounds
      tmplData.templates.forEach(async (tmpl: Template) => {
        if (tmpl.background_image_path) {
          try {
            const url = await fetchBackgroundBlobUrl(projectId, tmpl.id);
            setThumbnails((prev) => ({ ...prev, [tmpl.id]: url }));
          } catch {
            // Silently fall back to placeholder
          }
        }
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load project templates.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateTemplate = async (name: string) => {
    if (!projectId) return;
    const newTmpl = await createTemplate(projectId, { name });
    // Navigate directly to the designer for the new template
    navigate(`/projects/${projectId}/templates/${newTmpl.id}`);
  };

  const handleDeleteConfirm = async () => {
    if (!projectId || !templateToDelete) return;
    try {
      setIsDeleting(true);
      await deleteTemplate(projectId, templateToDelete.id);
      setTemplates((prev) => prev.filter((t) => t.id !== templateToDelete.id));
      setTemplateToDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete template.');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready':
        return { bg: 'rgba(16, 185, 129, 0.15)', text: '#34D399', border: '#059669' };
      case 'configured':
        return { bg: 'rgba(59, 130, 246, 0.15)', text: '#60A5FA', border: '#2563EB' };
      default:
        return { bg: 'rgba(245, 158, 11, 0.15)', text: '#FBBF24', border: '#D97706' };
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
            Templates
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
          value={0}
          onChange={(_e, val) => {
            if (val === 1) navigate(`/projects/${projectId}/datasets`);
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
            Certificate Templates
          </Typography>
          <Typography variant="body1" color="#94A3B8" mt={0.5}>
            Design, arrange dynamic fields, and configure visual certificate layouts for{' '}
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
            startIcon={<AddIcon />}
            onClick={() => setIsCreateOpen(true)}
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
            New Template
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
          <Typography color="#94A3B8">Loading certificate templates...</Typography>
        </Box>
      )}

      {/* Empty State */}
      {!isLoading && templates.length === 0 && (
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
            <DesignServicesIcon sx={{ fontSize: 32 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} color="white" gutterBottom>
            No Certificate Templates Yet
          </Typography>
          <Typography variant="body2" color="#94A3B8" mb={3} maxWidth={400} mx="auto">
            Get started by creating a template. Upload your background design and drag dynamic fields like recipient name, course, and date.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setIsCreateOpen(true)}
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
            Create First Template
          </Button>
        </Box>
      )}

      {/* Template Cards Grid */}
      {!isLoading && templates.length > 0 && (
        <Grid container spacing={3}>
          {templates.map((template) => {
            const statusStyle = getStatusColor(template.status);
            const thumb = thumbnails[template.id];

            return (
              <Grid item xs={12} sm={6} lg={4} key={template.id}>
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
                  {/* Thumbnail Banner */}
                  <Box
                    sx={{
                      height: 180,
                      bgcolor: '#0F172A',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      borderBottom: '1px solid #1E293B',
                    }}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={template.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          padding: '8px',
                        }}
                      />
                    ) : (
                      <Box textAlign="center" color="#475569">
                        <DesignServicesIcon sx={{ fontSize: 48, mb: 1, color: '#334155' }} />
                        <Typography variant="caption" display="block" color="#64748B">
                          No background uploaded
                        </Typography>
                      </Box>
                    )}

                    {/* Status Badge */}
                    <Chip
                      label={template.status.toUpperCase()}
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        bgcolor: statusStyle.bg,
                        color: statusStyle.text,
                        border: `1px solid ${statusStyle.border}`,
                        fontWeight: 700,
                        fontSize: '0.7rem',
                      }}
                    />
                  </Box>

                  {/* Card Details */}
                  <CardContent sx={{ flexGrow: 1, p: 3 }}>
                    <Typography variant="h6" fontWeight={700} noWrap title={template.name} color="white">
                      {template.name}
                    </Typography>

                    <Box display="flex" alignItems="center" gap={2} mt={2} color="#94A3B8">
                      <Box display="flex" alignItems="center" gap={0.5}>
                        <LayersIcon sx={{ fontSize: 16, color: '#6366F1' }} />
                        <Typography variant="caption" fontWeight={600}>
                          {template.fields?.length || 0} Dynamic Field{(template.fields?.length || 0) === 1 ? '' : 's'}
                        </Typography>
                      </Box>

                      {template.background_width && template.background_height && (
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <AspectRatioIcon sx={{ fontSize: 16, color: '#38BDF8' }} />
                          <Typography variant="caption">
                            {template.background_width} × {template.background_height} px
                          </Typography>
                        </Box>
                      )}
                    </Box>

                    <Typography variant="caption" display="block" color="#64748B" mt={2}>
                      Updated {new Date(template.updated_at).toLocaleDateString(undefined, {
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
                      startIcon={<DesignServicesIcon />}
                      onClick={() => navigate(`/projects/${projectId}/templates/${template.id}`)}
                      sx={{
                        bgcolor: '#6366F1',
                        fontWeight: 600,
                        textTransform: 'none',
                        px: 2,
                        '&:hover': { bgcolor: '#4F46E5' },
                      }}
                    >
                      Open Designer
                    </Button>

                    <Tooltip title="Delete Template">
                      <IconButton
                        size="small"
                        onClick={() => setTemplateToDelete(template)}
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

      {/* Create Template Dialog */}
      <CreateTemplateDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateTemplate}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(templateToDelete)}
        onClose={() => !isDeleting && setTemplateToDelete(null)}
        PaperProps={{
          sx: {
            bgcolor: '#1E293B',
            borderRadius: 3,
            border: '1px solid #334155',
            color: 'white',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Certificate Template</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: '#94A3B8' }}>
            Are you sure you want to delete <strong style={{ color: 'white' }}>{templateToDelete?.name}</strong>?
            This will permanently remove the template layout, configured fields, and uploaded background image.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={() => setTemplateToDelete(null)}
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
