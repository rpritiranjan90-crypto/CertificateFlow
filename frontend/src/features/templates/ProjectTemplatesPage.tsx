import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Add,
  DesignServices,
  DeleteOutline,
  Refresh,
  Layers,
  AspectRatio,
  WarningAmber,
  ArrowRight,
} from '@mui/icons-material';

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
import { ProjectTabBar } from '@/components/layout/ProjectTabBar';
import {
  CFCard,
  CFButton,
  CFBadge,
  CFPageHeader,
  CFEmptyState,
  CFSkeleton,
  CFModal,
} from '@/components/ui';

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

      // Fetch background previews for templates that have one
      const urls: Record<string, string> = {};
      await Promise.all(
        tmplData.templates.map(async (tmpl) => {
          if (tmpl.background_image_path) {
            try {
              const url = await fetchBackgroundBlobUrl(projectId, tmpl.id);
              urls[tmpl.id] = url;
            } catch {
              // Ignore failed background fetches
            }
          }
        })
      );
      setThumbnails(urls);
    } catch (err: any) {
      setError(err.message || 'Failed to load templates.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateSubmit = async (name: string) => {
    if (!projectId) return;
    const newTmpl = await createTemplate(projectId, {
      name,
    });
    setTemplates((prev) => [newTmpl, ...prev]);
    setIsCreateOpen(false);
    // Navigate straight to the designer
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

  return (
    <div className="min-h-screen bg-surface-base text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      {/* Tab Navigation */}
      {projectId && (
        <ProjectTabBar
          projectId={projectId}
          currentTab="templates"
          projectName={project?.name}
        />
      )}

      {/* Page Header */}
      <CFPageHeader
        title="Certificate Templates"
        description={`Visual layout engine and canvas coordinate templates for ${
          project?.name || 'this project'
        }.`}
        breadcrumbs={[
          { label: 'Projects', href: '/dashboard' },
          { label: project?.name || 'Project', href: `/projects/${projectId}/templates` },
          { label: 'Templates' },
        ]}
        actions={
          <div className="flex items-center space-x-3">
            <button
              onClick={loadData}
              disabled={isLoading}
              title="Refresh Templates"
              className="p-2.5 rounded-cf-md bg-surface-card hover:bg-surface-elevated border border-surface-border text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
            >
              <Refresh sx={{ fontSize: 20 }} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <CFButton
              variant="primary"
              onClick={() => setIsCreateOpen(true)}
              icon={<Add sx={{ fontSize: 20 }} />}
            >
              Create Template
            </CFButton>
          </div>
        }
      />

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center space-x-3">
          <WarningAmber sx={{ fontSize: 20 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CFSkeleton variant="card" height={280} />
          <CFSkeleton variant="card" height={280} />
          <CFSkeleton variant="card" height={280} />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && templates.length === 0 && (
        <CFEmptyState
          icon={<Layers sx={{ fontSize: 32 }} />}
          title="No Certificate Templates Created"
          description="Create your first template to upload a certificate background and configure dynamic text coordinates and QR verification seals."
          action={
            <CFButton
              variant="primary"
              onClick={() => setIsCreateOpen(true)}
              icon={<Add sx={{ fontSize: 18 }} />}
            >
              Create New Template
            </CFButton>
          }
        />
      )}

      {/* Templates Grid with 3D Document Tilt Cards */}
      {!isLoading && templates.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((tmpl) => {
            const hasBackground = !!thumbnails[tmpl.id];
            const width = tmpl.background_width || 1920;
            const height = tmpl.background_height || 1080;
            const isLandscape = width >= height;

            return (
              <CFCard
                key={tmpl.id}
                enableTilt
                glowOnHover
                className="overflow-hidden flex flex-col justify-between group hover:border-brand-light/40"
              >
                {/* Thumbnail Preview Area */}
                <div
                  onClick={() => navigate(`/projects/${projectId}/templates/${tmpl.id}`)}
                  className="relative h-44 bg-surface-elevated/40 border-b border-surface-border flex items-center justify-center overflow-hidden cursor-pointer group-hover:bg-surface-elevated/60 transition-colors"
                >
                  {hasBackground ? (
                    <img
                      src={thumbnails[tmpl.id]}
                      alt={tmpl.name}
                      className="max-h-full max-w-full object-contain p-2 cf-certificate-3d transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-2 text-slate-500">
                      <div className="w-12 h-12 rounded-cf-md bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 group-hover:text-indigo-300 transition-colors">
                        <DesignServices sx={{ fontSize: 24 }} />
                      </div>
                      <span className="text-[11px] font-medium">No background image yet</span>
                    </div>
                  )}

                  {/* Top Status & Aspect Ratio Badges */}
                  <div className="absolute top-2.5 left-2.5 flex items-center space-x-1.5">
                    <CFBadge
                      variant={
                        tmpl.status === 'ready'
                          ? 'success'
                          : tmpl.status === 'configured'
                          ? 'info'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {tmpl.status}
                    </CFBadge>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/60 text-slate-300 border border-white/10 flex items-center space-x-1">
                      <AspectRatio sx={{ fontSize: 12 }} />
                      <span>{isLandscape ? 'Landscape' : 'Portrait'}</span>
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 space-y-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white group-hover:text-brand-light transition-colors line-clamp-1">
                      {tmpl.name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {tmpl.fields?.length || 0} Dynamic {(tmpl.fields?.length || 0) === 1 ? 'Field' : 'Fields'} Configured
                    </p>
                  </div>

                  <div className="pt-3 border-t border-surface-border flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-mono text-[11px]">
                      {width} × {height}px
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setTemplateToDelete(tmpl)}
                        title="Delete Template"
                        className="p-1.5 rounded-cf-sm bg-surface-elevated/60 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <DeleteOutline sx={{ fontSize: 18 }} />
                      </button>

                      <CFButton
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/projects/${projectId}/templates/${tmpl.id}`)}
                        icon={<ArrowRight sx={{ fontSize: 16 }} />}
                      >
                        Launch Designer
                      </CFButton>
                    </div>
                  </div>
                </div>
              </CFCard>
            );
          })}
        </div>
      )}

      {/* Create Template Dialog */}
      <CreateTemplateDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateSubmit}
      />

      {/* Delete Confirmation Modal */}
      <CFModal
        open={Boolean(templateToDelete)}
        onClose={() => !isDeleting && setTemplateToDelete(null)}
        title="Delete Certificate Template"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Are you sure you want to delete <strong className="text-white">{templateToDelete?.name}</strong>?
            This will permanently remove the template canvas config, uploaded background asset, and all field coordinates.
          </p>

          <div className="pt-4 border-t border-surface-border flex items-center justify-end space-x-3">
            <CFButton
              variant="ghost"
              onClick={() => setTemplateToDelete(null)}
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
          </div>
        </div>
      </CFModal>
    </div>
  );
};
export default ProjectTemplatesPage;
