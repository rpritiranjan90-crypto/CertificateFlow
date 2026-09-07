import React, { useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  Calendar,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Award,
} from 'lucide-react';
import { ReportType, DateRangePreset } from '@/types/analytics';
import { analyticsService } from '@/services/analyticsService';

interface ReportExportDialogProps {
  projectId: string;
  projectName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportExportDialog: React.FC<ReportExportDialogProps> = ({
  projectId,
  projectName,
  isOpen,
  onClose,
}) => {
  const [reportType, setReportType] = useState<ReportType>('certificates');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [exporting, setExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setExporting(true);
    setError(null);
    setSuccessMsg(null);

    let startIso: string | undefined;
    let endIso: string | undefined;

    const now = new Date();
    if (datePreset === '7d') {
      const past = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startIso = past.toISOString();
      endIso = now.toISOString();
    } else if (datePreset === '30d') {
      const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      startIso = past.toISOString();
      endIso = now.toISOString();
    } else if (datePreset === 'custom') {
      if (!customStartDate || !customEndDate) {
        setError('Please choose both custom start and end dates.');
        setExporting(false);
        return;
      }
      if (new Date(customStartDate) > new Date(customEndDate)) {
        setError('Start date cannot be after end date.');
        setExporting(false);
        return;
      }
      startIso = new Date(customStartDate).toISOString();
      endIso = new Date(customEndDate + 'T23:59:59').toISOString();
    }

    try {
      if (reportType === 'certificates') {
        await analyticsService.downloadCertificateReport(projectId, startIso, endIso);
      } else if (reportType === 'email-deliveries') {
        await analyticsService.downloadEmailReport(projectId, startIso, endIso);
      } else if (reportType === 'verifications') {
        await analyticsService.downloadVerificationReport(projectId, startIso, endIso);
      }

      setSuccessMsg('Report downloaded successfully!');
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1800);
    } catch (err: any) {
      setError(err.message || 'Failed to export report.');
    } finally {
      setExporting(false);
    }
  };

  const reportDescriptions: Record<ReportType, { title: string; desc: string; columns: string[] }> = {
    certificates: {
      title: 'Certificates Report',
      desc: 'Complete export of all generated certificates, recipient mappings, issue dates, and verification status.',
      columns: [
        'Certificate ID',
        'Recipient Name',
        'Course Name',
        'Output Format',
        'Status',
        'Verification Status',
        'Verification Code',
        'Issue Date',
      ],
    },
    'email-deliveries': {
      title: 'Email Delivery Audit Report',
      desc: 'Detailed log of every email delivery attempt, status (sent/failed/pending), attempt counts, and error codes.',
      columns: [
        'Campaign Name',
        'Recipient Name',
        'Recipient Email',
        'Certificate ID',
        'Delivery Status',
        'Attempt Count',
        'Sent Timestamp',
      ],
    },
    verifications: {
      title: 'Verification Activity Report',
      desc: 'Public and QR verification audit history, verification outcomes, timestamps, and client user-agents.',
      columns: [
        'Certificate ID',
        'Recipient Name',
        'Verification Code Entered',
        'Verification Result',
        'Verification Method',
        'Timestamp',
      ],
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg p-6 rounded-2xl bg-surface-card border border-surface-border shadow-2xl space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-brand-primary/20 text-indigo-300 flex items-center justify-center border border-brand-primary/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Export Project Report</h3>
              <p className="text-[11px] text-slate-400">{projectName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleExport} className="space-y-4">
          {/* Report Type Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Select Report Type</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setReportType('certificates')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between space-y-2 transition-all ${
                  reportType === 'certificates'
                    ? 'bg-brand-primary/20 border-brand-primary text-white shadow-sm shadow-brand-primary/20'
                    : 'bg-surface-app border-surface-border text-slate-400 hover:text-slate-200'
                }`}
              >
                <Award className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-semibold">Certificates</span>
              </button>

              <button
                type="button"
                onClick={() => setReportType('email-deliveries')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between space-y-2 transition-all ${
                  reportType === 'email-deliveries'
                    ? 'bg-brand-primary/20 border-brand-primary text-white shadow-sm shadow-brand-primary/20'
                    : 'bg-surface-app border-surface-border text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mail className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold">Email Deliveries</span>
              </button>

              <button
                type="button"
                onClick={() => setReportType('verifications')}
                className={`p-3 rounded-xl border text-left flex flex-col justify-between space-y-2 transition-all ${
                  reportType === 'verifications'
                    ? 'bg-brand-primary/20 border-brand-primary text-white shadow-sm shadow-brand-primary/20'
                    : 'bg-surface-app border-surface-border text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold">Verifications</span>
              </button>
            </div>
          </div>

          {/* Report Summary Card */}
          <div className="p-3.5 rounded-xl bg-surface-app/70 border border-surface-border/80 space-y-2 text-xs">
            <p className="text-slate-300 font-medium">{reportDescriptions[reportType].desc}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {reportDescriptions[reportType].columns.map((col) => (
                <span
                  key={col}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700"
                >
                  {col}
                </span>
              ))}
            </div>
          </div>

          {/* Date Filter */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Date Range Filter</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'all', label: 'All Time' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'custom', label: 'Custom' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDatePreset(item.id as DateRangePreset)}
                  className={`py-2 px-2 text-center rounded-xl text-xs font-medium border transition-all ${
                    datePreset === item.id
                      ? 'bg-slate-700 border-slate-500 text-white font-semibold'
                      : 'bg-surface-app border-surface-border text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Date Inputs */}
          {datePreset === 'custom' && (
            <div className="grid grid-cols-2 gap-3 pt-1 animate-fadeIn">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Start Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="date"
                    required
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-app border border-surface-border text-xs text-slate-200 focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">End Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="date"
                    required
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-surface-app border border-surface-border text-xs text-slate-200 focus:outline-none focus:border-brand-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Export Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-surface-border/60">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={exporting}
              className="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-md shadow-brand-primary/25 transition-all flex items-center space-x-2 disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{exporting ? 'Generating CSV...' : 'Export CSV Report'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
