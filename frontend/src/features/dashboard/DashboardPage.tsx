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
  ExternalLink,
  AlertTriangle,
  Loader2,
  X,
  Layers,
  Award,
  Mail,
  ShieldCheck,
  TrendingUp,
  RefreshCw,
  BarChart2,
} from 'lucide-react';
import {
  TimeSeriesAreaChart,
  StatusBreakdownDonut,
} from '@/features/analytics/components/AnalyticsCharts';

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
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border/60 pb-6">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Operational Dashboard
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Overview
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Welcome back, {user?.full_name}. Real-time metrics across all your certificate operations.
          </p>
        </div>

        <div className="flex items-center space-x-3 self-start md:self-auto">
          <button
            onClick={() => {
              loadProjects();
              loadAnalytics();
            }}
            disabled={analyticsLoading || projectsLoading}
            title="Refresh Dashboard"
            className="p-2.5 rounded-xl bg-surface-card hover:bg-surface-elevated text-slate-300 hover:text-white border border-surface-border transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${analyticsLoading ? 'animate-spin text-brand-primary' : ''}`} />
          </button>

          <button
            onClick={() => {
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-sm font-semibold shadow-lg shadow-brand-primary/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* KPI 6-CARD ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Projects */}
        <div className="p-4 rounded-2xl bg-surface-card border border-surface-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Projects</span>
            <FolderPlus className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">
            {summary ? summary.projects : projects.length}
          </p>
        </div>

        {/* Templates */}
        <div className="p-4 rounded-2xl bg-surface-card border border-surface-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Templates</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">
            {summary ? summary.templates : 0}
          </p>
        </div>

        {/* Datasets */}
        <div className="p-4 rounded-2xl bg-surface-card border border-surface-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Datasets</span>
            <FolderPlus className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">
            {summary ? summary.datasets : 0}
          </p>
        </div>

        {/* Certificates */}
        <div className="p-4 rounded-2xl bg-surface-card border border-surface-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Certificates</span>
            <Award className="w-4 h-4 text-indigo-300" />
          </div>
          <div>
            <p className="text-2xl font-bold text-indigo-300 mt-2">
              {summary ? summary.certificates : 0}
            </p>
            <span className="text-[10px] text-slate-400">
              {summary ? summary.valid_certificates : 0} active
            </span>
          </div>
        </div>

        {/* Emails Sent */}
        <div className="p-4 rounded-2xl bg-surface-card border border-surface-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Emails Sent</span>
            <Mail className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-300 mt-2">
              {summary ? summary.emails_sent : 0}
            </p>
            <span className="text-[10px] text-slate-400">
              {summary ? `${summary.email_delivery_rate}% rate` : '0%'}
            </span>
          </div>
        </div>

        {/* Verifications */}
        <div className="p-4 rounded-2xl bg-surface-card border border-surface-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Verifications</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-cyan-300 mt-2">
              {summary ? summary.verification_attempts : 0}
            </p>
            <span className="text-[10px] text-emerald-400">
              {summary ? `${summary.successful_verifications} valid` : '0'}
            </span>
          </div>
        </div>
      </div>

      {/* TREND RESOLUTION SELECTOR */}
      <div className="flex items-center justify-between bg-surface-card p-3 rounded-2xl border border-surface-border">
        <div className="flex items-center space-x-2 text-xs text-slate-300">
          <TrendingUp className="w-4 h-4 text-brand-secondary" />
          <span className="font-semibold">Time Series Resolution:</span>
        </div>
        <div className="flex items-center space-x-1.5">
          {['daily', 'weekly', 'monthly'].map((intvl) => (
            <button
              key={intvl}
              onClick={() => setTrendInterval(intvl)}
              className={`px-3 py-1 rounded-xl text-xs font-medium capitalize transition-all ${
                trendInterval === intvl
                  ? 'bg-brand-primary text-white font-semibold shadow-sm'
                  : 'bg-surface-app text-slate-400 hover:text-slate-200'
              }`}
            >
              {intvl}
            </button>
          ))}
        </div>
      </div>

      {/* CHARTS GRID (Certificates & Emails Trends) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Certificate Generation Chart */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Certificates Generated</h3>
              <p className="text-[11px] text-slate-400">Creation timeline across projects</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              {certTrend?.total || 0} Total
            </span>
          </div>
          <TimeSeriesAreaChart
            data={certTrend?.points || []}
            color="#6366F1"
            gradientId="dashCertGrad"
            label="Certificates"
          />
        </div>

        {/* Email Delivery Chart */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Email Deliveries</h3>
              <p className="text-[11px] text-slate-400">Bulk delivery volume over time</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              {emailTrend?.total || 0} Sent
            </span>
          </div>
          <TimeSeriesAreaChart
            data={emailTrend?.points || []}
            color="#10B981"
            gradientId="dashEmailGrad"
            label="Emails Sent"
          />
        </div>
      </div>

      {/* BREAKDOWN & RECENT ACTIVITY GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Public Verifications & Status */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Verification Activity</h3>
            <span className="text-[11px] text-cyan-400 font-semibold">
              {summary?.verification_attempts || 0} total
            </span>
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
        </div>

        {/* Global Recent Activity Feed */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-bold text-white">Recent System Activity</h3>
                <p className="text-[11px] text-slate-400">Latest operations across all projects</p>
              </div>
              <span className="text-xs text-slate-400">{recentActivities.length} events</span>
            </div>

            {recentActivities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No recent activity logged yet.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-xl bg-surface-app/70 border border-surface-border/70 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-200">{act.action}</span>
                        {act.project_name && (
                          <span className="text-[10px] text-indigo-400 font-medium">
                            • {act.project_name}
                          </span>
                        )}
                        <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                          {act.entity_type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{act.description}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap">
                      {formatActivityDate(act.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PROJECTS SECTION */}
      <div className="space-y-4 pt-4 border-t border-surface-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Your Projects</h2>
            <p className="text-xs text-slate-400">Select a project to manage certificates, templates, and analytics.</p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-card border border-surface-border text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-all"
            />
          </div>
        </div>

        {/* Loading State */}
        {projectsLoading && (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
            <p className="text-xs text-slate-400">Loading your projects...</p>
          </div>
        )}

        {/* Error State */}
        {!projectsLoading && projectsError && (
          <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
            <p className="text-sm text-rose-300 font-medium">{projectsError}</p>
            <button
              onClick={loadProjects}
              className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-slate-600 text-slate-200 text-xs font-semibold transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!projectsLoading && !projectsError && projects.length === 0 && (
          <div className="p-12 rounded-2xl bg-surface-card border border-surface-border text-center space-y-4 max-w-lg mx-auto shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary mx-auto">
              <FolderPlus className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No projects yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Create your first certificate project to start designing templates and uploading recipient batches.
              </p>
            </div>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-lg shadow-brand-primary/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Project</span>
            </button>
          </div>
        )}

        {/* Filtered Empty State */}
        {!projectsLoading && !projectsError && projects.length > 0 && filteredProjects.length === 0 && (
          <div className="p-8 rounded-2xl bg-surface-card border border-surface-border text-center text-xs text-slate-400 space-y-2">
            <p>No projects match your search "{searchQuery}".</p>
            <button
              onClick={() => setSearchQuery('')}
              className="text-brand-secondary hover:underline font-semibold"
            >
              Clear Search
            </button>
          </div>
        )}

        {/* Project Cards Grid */}
        {!projectsLoading && !projectsError && filteredProjects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="p-6 rounded-2xl bg-surface-card border border-surface-border hover:border-slate-600 shadow-lg hover:shadow-black/30 transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-white group-hover:text-brand-secondary transition-colors line-clamp-1">
                      {project.name}
                    </h3>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-300 border border-slate-600">
                      {project.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                    {project.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-surface-border/60 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center space-x-1 text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatDate(project.updated_at)}</span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => navigate(`/projects/${project.id}/analytics`)}
                      title="View Project Analytics"
                      className="p-1.5 rounded-lg bg-surface-elevated/60 hover:bg-slate-700 text-slate-300 hover:text-indigo-300 transition-colors"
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
                      title="Rename / Edit Details"
                      className="p-1.5 rounded-lg bg-surface-elevated/60 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingProject(project)}
                      title="Delete Project"
                      className="p-1.5 rounded-lg bg-surface-elevated/60 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => navigate(`/projects/${project.id}/templates`)}
                      className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-brand-primary/20 hover:bg-brand-primary text-indigo-300 hover:text-white text-xs font-semibold border border-brand-primary/40 transition-all"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE PROJECT MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-surface-card border border-surface-border shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Create New Project</h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Project Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Python Workshop Certificates 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-app border border-surface-border text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Description (Optional)</label>
                <textarea
                  rows={3}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Brief notes on certificate criteria or event details..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-app border border-surface-border text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-md shadow-brand-primary/25 transition-all flex items-center space-x-2 disabled:opacity-60"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creating ? 'Creating...' : 'Create Project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RENAME / EDIT PROJECT MODAL */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-surface-card border border-surface-border shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Edit Project Details</h3>
              <button
                onClick={() => setEditingProject(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {updateError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {updateError}
              </div>
            )}

            <form onSubmit={handleUpdateProject} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Project Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-app border border-surface-border text-xs text-slate-100 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-app border border-surface-border text-xs text-slate-100 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-md shadow-brand-primary/25 transition-all flex items-center space-x-2 disabled:opacity-60"
                >
                  {updating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{updating ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md p-6 rounded-2xl bg-surface-card border border-rose-500/40 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-400">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Project</h3>
                <p className="text-xs text-slate-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete{' '}
              <strong className="text-white font-semibold">"{deletingProject.name}"</strong>? All associated certificate metadata will be removed.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-3">
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteProject}
                disabled={deleting}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-600/25 transition-all flex items-center space-x-2 disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Delete Project'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
