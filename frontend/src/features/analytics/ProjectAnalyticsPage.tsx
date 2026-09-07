import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Layers,
  Database,
  Award,
  Mail,
  BarChart2,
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

export const ProjectAnalyticsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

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
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight={700} color="white" gutterBottom sx={{ mb: 0.5 }}>
            Project Analytics & Insights
          </Typography>
          <Typography variant="body2" sx={{ color: '#94A3B8' }}>
            {analytics?.project_name ? `Operational metrics for ${analytics.project_name}` : 'Detailed project statistics'}
          </Typography>
        </Box>

        <Box display="flex" alignItems="center" gap={2}>
          <Button
            variant="outlined"
            onClick={() => navigate('/dashboard')}
            sx={{
              color: '#94A3B8',
              borderColor: '#334155',
              textTransform: 'none',
              '&:hover': { color: 'white', borderColor: '#64748B', bgcolor: 'rgba(255,255,255,0.05)' },
            }}
          >
            Back to Dashboard
          </Button>

          <button
            onClick={() => setIsExportOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-md shadow-brand-primary/25 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </Box>
      </Box>

      {/* 5-Tab Project Navigation */}
      <Box sx={{ borderBottom: '1px solid #1E293B', mb: 3 }}>
        <Tabs
          value={4}
          onChange={(_e, val) => {
            if (val === 0) navigate(`/projects/${projectId}/templates`);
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
                <Layers className="w-4 h-4" />
                <span>Templates</span>
              </Box>
            }
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.95rem', color: '#94A3B8' }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <Database className="w-4 h-4" />
                <span>Datasets & Validation</span>
              </Box>
            }
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.95rem', color: '#94A3B8' }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <Award className="w-4 h-4" />
                <span>Certificates</span>
              </Box>
            }
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.95rem', color: '#94A3B8' }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <Mail className="w-4 h-4" />
                <span>Email Campaigns</span>
              </Box>
            }
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.95rem', color: '#94A3B8' }}
          />
          <Tab
            label={
              <Box display="flex" alignItems="center" gap={1}>
                <BarChart2 className="w-4 h-4 text-indigo-400" />
                <span className="text-white">Analytics</span>
              </Box>
            }
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.95rem', color: 'white' }}
          />
        </Tabs>
      </Box>

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <CircularProgress size={36} sx={{ color: '#6366F1' }} />
          <p className="text-xs text-slate-400">Loading project analytics...</p>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <Alert severity="error" sx={{ bgcolor: 'rgba(244,63,94,0.1)', color: '#FDA4AF', border: '1px solid rgba(244,63,94,0.3)' }}>
          {error}
        </Alert>
      )}

      {/* Content */}
      {!loading && !error && analytics && (
        <div className="space-y-6">
          {/* KPI Top Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-surface-card border border-surface-border">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Templates</span>
              <p className="text-2xl font-bold text-white mt-1">{analytics.summary.templates}</p>
            </div>
            <div className="p-4 rounded-2xl bg-surface-card border border-surface-border">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Datasets</span>
              <p className="text-2xl font-bold text-white mt-1">{analytics.datasets.total}</p>
              <span className="text-[10px] text-emerald-400">{analytics.datasets.validated} validated</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-card border border-surface-border">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Certificates</span>
              <p className="text-2xl font-bold text-indigo-300 mt-1">{analytics.certificates.total}</p>
              <span className="text-[10px] text-slate-400">{analytics.certificates.valid} active</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-card border border-surface-border">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Emails Sent</span>
              <p className="text-2xl font-bold text-emerald-300 mt-1">{analytics.emails.sent}</p>
              <span className="text-[10px] text-slate-400">{analytics.emails.delivery_rate}% rate</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-card border border-surface-border">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Verifications</span>
              <p className="text-2xl font-bold text-cyan-300 mt-1">{analytics.verifications.total_attempts}</p>
              <span className="text-[10px] text-emerald-400">{analytics.verifications.valid} valid</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-card border border-surface-border">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Revocations</span>
              <p className="text-2xl font-bold text-rose-400 mt-1">{analytics.certificates.revoked}</p>
              <span className="text-[10px] text-slate-400">revoked certs</span>
            </div>
          </div>

          {/* Interval Control */}
          <div className="flex items-center justify-between bg-surface-card p-3 rounded-2xl border border-surface-border">
            <div className="flex items-center space-x-2 text-xs text-slate-300">
              <TrendingUp className="w-4 h-4 text-brand-secondary" />
              <span className="font-semibold">Trend Resolution:</span>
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

          {/* Section 1: Certificate Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Certificate Generation Timeline</h3>
                  <p className="text-[11px] text-slate-400">Issued credentials over time</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {certTrend?.total || 0} Total in Window
                </span>
              </div>
              <TimeSeriesAreaChart
                data={certTrend?.points || []}
                color="#6366F1"
                gradientId="projCertGrad"
                label="Certificates"
              />
            </div>

            <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-5 flex flex-col justify-between">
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
            </div>
          </div>

          {/* Section 2: Email & Verification Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Email Deliveries Card */}
            <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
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
                <div className="p-2 rounded-xl bg-surface-app">
                  <span className="text-[10px] text-slate-400">Recipients</span>
                  <p className="text-sm font-bold text-white">{analytics.emails.total_recipients}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-app">
                  <span className="text-[10px] text-slate-400">Pending</span>
                  <p className="text-sm font-bold text-amber-300">{analytics.emails.pending}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-app">
                  <span className="text-[10px] text-slate-400">Skipped</span>
                  <p className="text-sm font-bold text-slate-400">{analytics.emails.skipped}</p>
                </div>
              </div>
            </div>

            {/* Public Verifications Card */}
            <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Public Verification Audit</h3>
                  <p className="text-[11px] text-slate-400">QR & manual verification attempts</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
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
            </div>
          </div>

          {/* Section 3: Dataset Health & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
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
            </div>

            <div className="lg:col-span-2 p-6 rounded-2xl bg-surface-card border border-surface-border space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Recent Project Activity</h3>
                  <p className="text-[11px] text-slate-400">Audit trail of actions and system events</p>
                </div>
                <button
                  onClick={loadData}
                  title="Refresh Activity"
                  className="p-1.5 rounded-lg bg-surface-app text-slate-400 hover:text-white transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {analytics.recent_activity.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No activity recorded for this project yet.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {analytics.recent_activity.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl bg-surface-app/70 border border-surface-border/70 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-slate-200">{act.action}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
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
            </div>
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
