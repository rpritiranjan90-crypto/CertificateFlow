import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Download,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { analyticsService } from '@/services/analyticsService';
import {
  ProjectAnalyticsResponse,
  TimeSeriesResponse,
} from '@/types/analytics';
import {
  TimeSeriesAreaChart,
  StatusBreakdownDonut,
  MetricProgressBar,
} from './components/AnalyticsCharts';
import { ReportExportDialog } from '@/features/reports/ReportExportDialog';
import { ProjectTabBar } from '@/components/layout/ProjectTabBar';
import {
  CFCard,
  CFButton,
  CFPageHeader,
  CFSkeleton,
} from '@/components/ui';

export const ProjectAnalyticsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const [analytics, setAnalytics] = useState<ProjectAnalyticsResponse | null>(null);
  const [certTrend, setCertTrend] = useState<TimeSeriesResponse | null>(null);
  const [emailTrend, setEmailTrend] = useState<TimeSeriesResponse | null>(null);
  const [verTrend, setVerTrend] = useState<TimeSeriesResponse | null>(null);
  const [trendInterval, setTrendInterval] = useState<string>('daily');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  const loadData = async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const [projData, cTrend, eTrend, vTrend] = await Promise.all([
        analyticsService.getProjectAnalytics(projectId),
        analyticsService.getCertificateTrend(undefined, undefined, trendInterval),
        analyticsService.getEmailTrend(undefined, undefined, trendInterval),
        analyticsService.getVerificationTrend(undefined, undefined, trendInterval),
      ]);
      setAnalytics(projData);
      setCertTrend(cTrend);
      setEmailTrend(eTrend);
      setVerTrend(vTrend);
    } catch (err: any) {
      setError(err.message || 'Failed to load project analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId, trendInterval]);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-screen bg-surface-base text-slate-100 py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* 5-Tab Project Navigation */}
      {projectId && (
        <ProjectTabBar
          projectId={projectId}
          currentTab="analytics"
          projectName={analytics?.project_name}
        />
      )}

      {/* Header */}
      <CFPageHeader
        title="Project Analytics & Insights"
        description={analytics?.project_name ? `Operational telemetry and distribution metrics for ${analytics.project_name}` : 'Detailed project statistics'}
        breadcrumbs={[
          { label: 'Projects', href: '/dashboard' },
          { label: analytics?.project_name || 'Project', href: `/projects/${projectId}/email-campaigns` },
          { label: 'Analytics' },
        ]}
        actions={
          <div className="flex items-center space-x-3">
            <button
              onClick={loadData}
              disabled={loading}
              title="Refresh Analytics"
              className="p-2.5 rounded-cf-md bg-surface-card hover:bg-surface-elevated border border-surface-border text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <CFButton
              variant="primary"
              onClick={() => setIsExportOpen(true)}
              icon={<Download className="w-4 h-4" />}
            >
              Export Report
            </CFButton>
          </div>
        }
      />

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <CFSkeleton key={n} variant="card" height={100} />
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="p-4 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Content */}
      {!loading && !error && analytics && (
        <div className="space-y-6">
          {/* KPI Top Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <CFCard className="p-4">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Templates</span>
              <p className="text-2xl font-bold text-white mt-1">{analytics.summary.templates}</p>
            </CFCard>
            <CFCard className="p-4">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Datasets</span>
              <p className="text-2xl font-bold text-white mt-1">{analytics.datasets.total}</p>
              <span className="text-[10px] text-emerald-400 font-medium">{analytics.datasets.validated} validated</span>
            </CFCard>
            <CFCard className="p-4 border-indigo-500/20 bg-indigo-950/10">
              <span className="text-[10px] uppercase tracking-wider text-indigo-300 font-semibold">Certificates</span>
              <p className="text-2xl font-bold text-indigo-300 mt-1">{analytics.certificates.total}</p>
              <span className="text-[10px] text-slate-400">{analytics.certificates.valid} active</span>
            </CFCard>
            <CFCard className="p-4 border-emerald-500/20 bg-emerald-950/10">
              <span className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Emails Sent</span>
              <p className="text-2xl font-bold text-emerald-300 mt-1">{analytics.emails.sent}</p>
              <span className="text-[10px] text-slate-400">{analytics.emails.delivery_rate}% rate</span>
            </CFCard>
            <CFCard className="p-4 border-cyan-500/20 bg-cyan-950/10">
              <span className="text-[10px] uppercase tracking-wider text-cyan-300 font-semibold">Verifications</span>
              <p className="text-2xl font-bold text-cyan-300 mt-1">{analytics.verifications.total_attempts}</p>
              <span className="text-[10px] text-emerald-400 font-medium">{analytics.verifications.valid} valid</span>
            </CFCard>
            <CFCard className="p-4 border-rose-500/20 bg-rose-950/10">
              <span className="text-[10px] uppercase tracking-wider text-rose-400 font-semibold">Revocations</span>
              <p className="text-2xl font-bold text-rose-400 mt-1">{analytics.certificates.revoked}</p>
              <span className="text-[10px] text-slate-400">revoked certs</span>
            </CFCard>
          </div>

          {/* Interval Control */}
          <CFCard className="p-3 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs text-slate-300">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span className="font-semibold">Trend Resolution:</span>
            </div>
            <div className="flex items-center space-x-1.5">
              {['daily', 'weekly', 'monthly'].map((intvl) => (
                <button
                  key={intvl}
                  onClick={() => setTrendInterval(intvl)}
                  className={`px-3 py-1 rounded-cf-sm text-xs font-medium capitalize transition-all cursor-pointer ${
                    trendInterval === intvl
                      ? 'bg-brand-primary text-white font-semibold shadow-sm shadow-brand-primary/20'
                      : 'bg-surface-elevated text-slate-400 hover:text-white'
                  }`}
                >
                  {intvl}
                </button>
              ))}
            </div>
          </CFCard>

          {/* Section 1: Certificate Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <CFCard className="lg:col-span-2 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Certificate Generation Timeline</h3>
                  <p className="text-[11px] text-slate-400">Issued credentials over time</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {certTrend?.total || 0} Total in Window
                </span>
              </div>
              <TimeSeriesAreaChart
                data={certTrend?.points || []}
                color="#6366F1"
                gradientId="projCertGrad"
                label="Certificates"
              />
            </CFCard>

            <CFCard className="p-6 space-y-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Certificate Status</h3>
                <p className="text-[11px] text-slate-400 mb-4">Integrity and validity distribution</p>
                <StatusBreakdownDonut
                  items={[
                    { label: 'Valid', value: analytics.certificates.valid, color: '#10B981' },
                    { label: 'Revoked', value: analytics.certificates.revoked, color: '#F43F5E' },
                  ]}
                  centerLabel="Certificates"
                />
              </div>
              <div className="space-y-2 pt-3 border-t border-surface-border/60">
                <MetricProgressBar
                  label="Today"
                  value={analytics.certificates.generated_today}
                  total={analytics.certificates.total}
                  color="#6366F1"
                />
                <MetricProgressBar
                  label="This Week"
                  value={analytics.certificates.generated_this_week}
                  total={analytics.certificates.total}
                  color="#8B5CF6"
                />
                <MetricProgressBar
                  label="This Month"
                  value={analytics.certificates.generated_this_month}
                  total={analytics.certificates.total}
                  color="#EC4899"
                />
              </div>
            </CFCard>
          </div>

          {/* Section 2: Email & Verification Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Email Deliveries Card */}
            <CFCard className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Email Delivery Performance</h3>
                  <p className="text-[11px] text-slate-400">
                    {analytics.emails.campaigns} campaigns ({analytics.emails.delivery_rate}% success)
                  </p>
                </div>
                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-emerald-400 font-semibold">{analytics.emails.sent} Sent</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-rose-400 font-semibold">{analytics.emails.failed} Failed</span>
                </div>
              </div>
              <TimeSeriesAreaChart
                data={emailTrend?.points || []}
                color="#10B981"
                gradientId="projEmailGrad"
                label="Emails Sent"
              />
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-surface-border/60 text-center">
                <div className="p-2 rounded-cf-sm bg-surface-elevated">
                  <span className="text-[10px] text-slate-400 font-medium">Recipients</span>
                  <p className="text-sm font-bold text-white">{analytics.emails.total_recipients}</p>
                </div>
                <div className="p-2 rounded-cf-sm bg-surface-elevated">
                  <span className="text-[10px] text-slate-400 font-medium">Pending</span>
                  <p className="text-sm font-bold text-amber-300">{analytics.emails.pending}</p>
                </div>
                <div className="p-2 rounded-cf-sm bg-surface-elevated">
                  <span className="text-[10px] text-slate-400 font-medium">Skipped</span>
                  <p className="text-sm font-bold text-slate-400">{analytics.emails.skipped}</p>
                </div>
              </div>
            </CFCard>

            {/* Public Verifications Card */}
            <CFCard className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Public Verification Audit</h3>
                  <p className="text-[11px] text-slate-400">QR & manual verification attempts</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  {analytics.verifications.total_attempts} Lookups
                </span>
              </div>
              <StatusBreakdownDonut
                items={[
                  { label: 'Valid', value: analytics.verifications.valid, color: '#10B981' },
                  { label: 'Revoked', value: analytics.verifications.revoked, color: '#F59E0B' },
                  { label: 'Invalid / Fake', value: analytics.verifications.invalid, color: '#F43F5E' },
                  { label: 'Not Found', value: analytics.verifications.not_found, color: '#64748B' },
                ]}
                centerLabel="Verifications"
              />
              <div className="pt-2">
                <TimeSeriesAreaChart
                  data={verTrend?.points || []}
                  color="#06B6D4"
                  gradientId="projVerGrad"
                  height={120}
                  label="Verification Lookups"
                />
              </div>
            </CFCard>
          </div>

          {/* Section 3: Dataset Health & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <CFCard className="p-6 space-y-4">
              <h3 className="text-sm font-bold text-white">Dataset Ingestion Health</h3>
              <p className="text-[11px] text-slate-400">Recipient source data validation status</p>
              <StatusBreakdownDonut
                items={[
                  { label: 'Validated', value: analytics.datasets.validated, color: '#10B981' },
                  { label: 'Invalid', value: analytics.datasets.invalid, color: '#F43F5E' },
                  { label: 'Pending', value: analytics.datasets.pending, color: '#F59E0B' },
                ]}
                centerLabel="Datasets"
              />
            </CFCard>

            <CFCard className="lg:col-span-2 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Recent Project Activity</h3>
                  <p className="text-[11px] text-slate-400">Audit trail of actions and system events</p>
                </div>
                <button
                  onClick={loadData}
                  title="Refresh Activity"
                  className="p-1.5 rounded-cf-sm bg-surface-elevated text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {analytics.recent_activity.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No activity recorded for this project yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {analytics.recent_activity.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-cf-md bg-surface-elevated/50 border border-surface-border flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-slate-200">{act.action}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-full bg-surface-elevated text-slate-400 border border-surface-border">
                            {act.entity_type}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{act.description}</p>
                      </div>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">
                        {formatDate(act.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CFCard>
          </div>
        </div>
      )}

      {/* Report Export Dialog */}
      {projectId && analytics && (
        <ReportExportDialog
          projectId={projectId}
          projectName={analytics.project_name}
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
        />
      )}
    </div>
  );
};
export default ProjectAnalyticsPage;
