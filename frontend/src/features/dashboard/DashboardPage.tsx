import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/AuthContext';
import { Project, ProjectListResponse } from '@/types/project';
import {
  DashboardSummary,
  TimeSeriesResponse,
  RecentActivity,
} from '@/types/analytics';
import { fetchApi } from '@/services/api';
import { analyticsService } from '@/services/analyticsService';
import {
  Plus,
  Search,
  FolderPlus,
  Calendar,
  Trash2,
  Edit2,
  AlertTriangle,
  Layers,
  Award,
  Mail,
  ShieldCheck,
  TrendingUp,
  RefreshCw,
  BarChart2,
  ArrowRight,
} from 'lucide-react';
import {
  TimeSeriesAreaChart,
  StatusBreakdownDonut,
} from '@/features/analytics/components/AnalyticsCharts';
import {
  CFCard,
  CFKpiCard,
  CFButton,
  CFBadge,
  CFPageHeader,
  CFEmptyState,
  CFSkeleton,
  CFModal,
} from '@/components/ui';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Projects State
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState<boolean>(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Global Analytics State
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [certTrend, setCertTrend] = useState<TimeSeriesResponse | null>(null);
  const [emailTrend, setEmailTrend] = useState<TimeSeriesResponse | null>(null);
  const [verTrend, setVerTrend] = useState<TimeSeriesResponse | null>(null);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState<boolean>(true);
  const [trendInterval, setTrendInterval] = useState<string>('daily');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [newProjectName, setNewProjectName] = useState<string>('');
  const [newProjectDesc, setNewProjectDesc] = useState<string>('');
  const [creating, setCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editDesc, setEditDesc] = useState<string>('');
  const [updating, setUpdating] = useState<boolean>(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadProjects = async () => {
    setProjectsLoading(true);
    setProjectsError(null);
    try {
      const data: ProjectListResponse = await fetchApi('/api/v1/projects');
      setProjects(data.projects || []);
    } catch (err: any) {
      setProjectsError(err.message || 'Failed to load projects');
    } finally {
      setProjectsLoading(false);
    }
  };

  const loadAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const [sumData, cTrend, eTrend, vTrend, actData] = await Promise.all([
        analyticsService.getDashboardSummary(),
        analyticsService.getCertificateTrend(undefined, undefined, trendInterval),
        analyticsService.getEmailTrend(undefined, undefined, trendInterval),
        analyticsService.getVerificationTrend(undefined, undefined, trendInterval),
        analyticsService.getDashboardActivity(1, 10),
      ]);
      setSummary(sumData);
      setCertTrend(cTrend);
      setEmailTrend(eTrend);
      setVerTrend(vTrend);
      setRecentActivities(actData.items || []);
    } catch (err: any) {
      console.error('Failed to load dashboard analytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [trendInterval]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) {
      setCreateError('Please enter a project name.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const created: Project = await fetchApi('/api/v1/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: newProjectName.trim(),
          description: newProjectDesc.trim() || undefined,
        }),
      });
      setProjects([created, ...projects]);
      setIsCreateOpen(false);
      setNewProjectName('');
      setNewProjectDesc('');
      loadAnalytics();
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !editName.trim()) {
      setUpdateError('Please enter a project name.');
      return;
    }

    setUpdating(true);
    setUpdateError(null);
    try {
      const updated: Project = await fetchApi(`/api/v1/projects/${editingProject.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim(),
        }),
      });
      setProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
      setEditingProject(null);
    } catch (err: any) {
      setUpdateError(err.message || 'Failed to update project.');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!deletingProject) return;
    setDeleting(true);
    try {
      await fetchApi(`/api/v1/projects/${deletingProject.id}`, {
        method: 'DELETE',
      });
      setProjects(projects.filter((p) => p.id !== deletingProject.id));
      setDeletingProject(null);
      loadAnalytics();
    } catch (err: any) {
      alert(`Error deleting project: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatDate = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return 'Recently';
    }
  };

  const formatActivityDate = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Dashboard Page Header */}
      <CFPageHeader
        title="Operational Dashboard"
        subtitle={`Welcome back, ${user?.full_name || 'Admin'}. Real-time metrics across all your certificate operations.`}
        badge={
          <CFBadge variant="brand" size="sm">
            Workspace Overview
          </CFBadge>
        }
        actions={
          <>
            <CFButton
              variant="glass"
              size="sm"
              onClick={() => {
                loadProjects();
                loadAnalytics();
              }}
              loading={analyticsLoading || projectsLoading}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </CFButton>
            <CFButton
              variant="primary"
              size="sm"
              onClick={() => {
                setCreateError(null);
                setIsCreateOpen(true);
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              New Project
            </CFButton>
          </>
        }
      />

      {/* KPI 6-CARD AURORA GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <CFKpiCard
          title="Projects"
          value={summary ? summary.projects : projects.length}
          icon={FolderPlus}
          accentColor="indigo"
          loading={analyticsLoading && !summary}
        />
        <CFKpiCard
          title="Templates"
          value={summary ? summary.templates : 0}
          icon={Layers}
          accentColor="purple"
          loading={analyticsLoading && !summary}
        />
        <CFKpiCard
          title="Datasets"
          value={summary ? summary.datasets : 0}
          icon={FolderPlus}
          accentColor="emerald"
          loading={analyticsLoading && !summary}
        />
        <CFKpiCard
          title="Certificates"
          value={summary ? summary.certificates : 0}
          subtitle={`${summary?.valid_certificates || 0} active`}
          icon={Award}
          accentColor="indigo"
          loading={analyticsLoading && !summary}
        />
        <CFKpiCard
          title="Emails Sent"
          value={summary ? summary.emails_sent : 0}
          subtitle={summary ? `${summary.email_delivery_rate}% delivery` : '0%'}
          icon={Mail}
          accentColor="emerald"
          loading={analyticsLoading && !summary}
        />
        <CFKpiCard
          title="Verifications"
          value={summary ? summary.verification_attempts : 0}
          subtitle={`${summary?.successful_verifications || 0} valid`}
          icon={ShieldCheck}
          accentColor="cyan"
          loading={analyticsLoading && !summary}
        />
      </div>

      {/* TIME SERIES RESOLUTION SELECTOR */}
      <CFCard className="p-3 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-xs text-slate-300">
          <TrendingUp className="w-4 h-4 text-brand-secondary" />
          <span className="font-semibold">Analytics Interval Resolution:</span>
        </div>
        <div className="flex items-center space-x-1.5">
          {['daily', 'weekly', 'monthly'].map((intvl) => (
            <button
              key={intvl}
              onClick={() => setTrendInterval(intvl)}
              className={`px-3 py-1 rounded-cf-sm text-xs font-semibold capitalize transition-all duration-180 cursor-pointer ${
                trendInterval === intvl
                  ? 'bg-gradient-to-r from-brand-primary to-brand-hover text-white shadow-sm'
                  : 'bg-surface-elevated/50 text-slate-400 hover:text-slate-100'
              }`}
            >
              {intvl}
            </button>
          ))}
        </div>
      </CFCard>

      {/* CHARTS 2-COL GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Certificate Trend */}
        <CFCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Certificates Generated</h3>
              <p className="text-[11px] text-slate-400">Creation timeline across active projects</p>
            </div>
            <CFBadge variant="brand" size="sm">
              {certTrend?.total || 0} Total
            </CFBadge>
          </div>
          <TimeSeriesAreaChart
            data={certTrend?.points || []}
            color="#6366F1"
            gradientId="dashCertGrad"
            label="Certificates"
          />
        </CFCard>

        {/* Email Trend */}
        <CFCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Email Deliveries</h3>
              <p className="text-[11px] text-slate-400">Bulk delivery volume timeline</p>
            </div>
            <CFBadge variant="success" size="sm">
              {emailTrend?.total || 0} Sent
            </CFBadge>
          </div>
          <TimeSeriesAreaChart
            data={emailTrend?.points || []}
            color="#10B981"
            gradientId="dashEmailGrad"
            label="Emails Sent"
          />
        </CFCard>
      </div>

      {/* BREAKDOWN & RECENT ACTIVITY GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Verification Activity */}
        <CFCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white tracking-tight">Verification Status</h3>
            <CFBadge variant="info" size="sm">
              {summary?.verification_attempts || 0} Total
            </CFBadge>
          </div>
          <StatusBreakdownDonut
            items={[
              { label: 'Valid', value: summary?.successful_verifications || 0, color: '#10B981' },
              { label: 'Revoked', value: summary?.revoked_verifications || 0, color: '#F59E0B' },
            ]}
            centerLabel="Verifications"
          />
          <div className="pt-2">
            <TimeSeriesAreaChart
              data={verTrend?.points || []}
              color="#06B6D4"
              gradientId="dashVerGrad"
              height={120}
              label="Verifications"
            />
          </div>
        </CFCard>

        {/* Recent Activity Stream */}
        <CFCard className="lg:col-span-2 p-6 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight">Recent Activity Stream</h3>
                <p className="text-[11px] text-slate-400">Audit trail events across projects</p>
              </div>
              <CFBadge variant="neutral" size="sm">
                {recentActivities.length} Events
              </CFBadge>
            </div>

            {recentActivities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No recent activity logged yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-cf-md bg-surface-elevated/40 border border-surface-border/70 flex items-start justify-between gap-3 text-xs hover:border-white/20 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-200">{act.action}</span>
                        {act.project_name && (
                          <span className="text-[10px] text-indigo-400 font-medium">
                            • {act.project_name}
                          </span>
                        )}
                        <span className="text-[10px] uppercase px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-400 border border-slate-700 font-mono">
                          {act.entity_type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{act.description}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap font-mono">
                      {formatActivityDate(act.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CFCard>
      </div>

      {/* PROJECTS MANAGEMENT SECTION */}
      <div className="space-y-4 pt-4 border-t border-surface-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight font-sans">Your Projects</h2>
            <p className="text-xs text-slate-400">Select a project to access templates, recipients, and generation workflows.</p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by name..."
              className="w-full pl-10 pr-4 py-2 rounded-cf-md cf-glass-input text-xs text-slate-100 placeholder-slate-500"
            />
          </div>
        </div>

        {/* Loading Skeletons */}
        {projectsLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <CFSkeleton variant="card" />
            <CFSkeleton variant="card" />
            <CFSkeleton variant="card" />
          </div>
        )}

        {/* Error State */}
        {!projectsLoading && projectsError && (
          <div className="p-6 rounded-cf-lg bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
            <p className="text-sm text-rose-300 font-medium">{projectsError}</p>
            <CFButton variant="secondary" size="sm" onClick={loadProjects}>
              Try Again
            </CFButton>
          </div>
        )}

        {/* Empty State */}
        {!projectsLoading && !projectsError && projects.length === 0 && (
          <CFEmptyState
            icon={FolderPlus}
            title="No projects yet"
            description="Create your first certificate project to start designing visual templates and uploading recipient spreadsheets."
            action={
              <CFButton
                variant="primary"
                onClick={() => setIsCreateOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                Create First Project
              </CFButton>
            }
          />
        )}

        {/* Filtered Empty State */}
        {!projectsLoading && !projectsError && projects.length > 0 && filteredProjects.length === 0 && (
          <div className="p-8 rounded-cf-lg cf-glass text-center text-xs text-slate-400 space-y-2">
            <p>No projects match your search "{searchQuery}".</p>
            <button
              onClick={() => setSearchQuery('')}
              className="text-brand-secondary hover:underline font-semibold cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        )}

        {/* Project 3D Tilt Cards Grid */}
        {!projectsLoading && !projectsError && filteredProjects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <CFCard
                key={project.id}
                enableTilt
                glowOnHover
                className="p-6 flex flex-col justify-between space-y-4 group hover:border-brand-primary/40"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-white group-hover:text-brand-light transition-colors line-clamp-1">
                      {project.name}
                    </h3>
                    <CFBadge variant="neutral" size="sm">
                      {project.status}
                    </CFBadge>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px] leading-relaxed">
                    {project.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-surface-border flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center space-x-1.5 text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatDate(project.updated_at)}</span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => navigate(`/projects/${project.id}/analytics`)}
                      title="Project Analytics"
                      className="p-2 rounded-cf-sm bg-surface-elevated/70 hover:bg-slate-700 text-slate-300 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      <BarChart2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingProject(project);
                        setEditName(project.name);
                        setEditDesc(project.description || '');
                        setUpdateError(null);
                      }}
                      title="Rename / Edit"
                      className="p-2 rounded-cf-sm bg-surface-elevated/70 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingProject(project)}
                      title="Delete Project"
                      className="p-2 rounded-cf-sm bg-surface-elevated/70 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <CFButton
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/projects/${project.id}/templates`)}
                      icon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Open
                    </CFButton>
                  </div>
                </div>
              </CFCard>
            ))}
          </div>
        )}
      </div>

      {/* CREATE PROJECT MODAL */}
      <CFModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create New Project"
        subtitle="Establish a new workspace for certificate templates and batch distributions."
      >
        {createError && (
          <div className="p-3 rounded-cf-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 mb-4">
            {createError}
          </div>
        )}

        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Project Name *</label>
            <input
              type="text"
              required
              autoFocus
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="e.g. AI Symposium 2026 Certificates"
              className="w-full px-3.5 py-2.5 rounded-cf-md cf-glass-input text-xs text-slate-100 placeholder-slate-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Description (Optional)</label>
            <textarea
              rows={3}
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
              placeholder="Notes on issuing authority, event criteria, or dates..."
              className="w-full px-3.5 py-2.5 rounded-cf-md cf-glass-input text-xs text-slate-100 placeholder-slate-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3">
            <CFButton variant="ghost" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </CFButton>
            <CFButton variant="primary" size="sm" type="submit" loading={creating}>
              Create Project
            </CFButton>
          </div>
        </form>
      </CFModal>

      {/* EDIT PROJECT MODAL */}
      <CFModal
        isOpen={!!editingProject}
        onClose={() => setEditingProject(null)}
        title="Edit Project Details"
        subtitle="Update project title and description metadata."
      >
        {updateError && (
          <div className="p-3 rounded-cf-md bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 mb-4">
            {updateError}
          </div>
        )}

        <form onSubmit={handleUpdateProject} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Project Name *</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-cf-md cf-glass-input text-xs text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Description</label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-cf-md cf-glass-input text-xs text-slate-100 resize-none"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3">
            <CFButton variant="ghost" size="sm" type="button" onClick={() => setEditingProject(null)}>
              Cancel
            </CFButton>
            <CFButton variant="primary" size="sm" type="submit" loading={updating}>
              Save Changes
            </CFButton>
          </div>
        </form>
      </CFModal>

      {/* DELETE CONFIRMATION MODAL */}
      <CFModal
        isOpen={!!deletingProject}
        onClose={() => setDeletingProject(null)}
        title="Delete Project"
        subtitle="This action cannot be undone."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400 mt-0.5" />
            <p className="text-xs leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-white font-semibold">"{deletingProject?.name}"</strong>? All associated templates, datasets, and generated certificates will be deleted.
            </p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <CFButton variant="ghost" size="sm" onClick={() => setDeletingProject(null)}>
              Cancel
            </CFButton>
            <CFButton variant="danger" size="sm" onClick={handleDeleteProject} loading={deleting}>
              Delete Permanently
            </CFButton>
          </div>
        </div>
      </CFModal>
    </div>
  );
};
