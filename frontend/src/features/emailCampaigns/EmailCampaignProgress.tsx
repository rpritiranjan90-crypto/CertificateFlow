import React, { useEffect, useState } from 'react';
import { EmailCampaign } from '../../types/emailCampaign';
import {
  getCampaignProgress,
  sendEmailCampaign,
  retryFailedDeliveries,
  cancelEmailCampaign,
} from '../../services/emailCampaignService';
import { CFCard } from '@/components/ui/CFCard';
import { CFButton } from '@/components/ui/CFButton';
import { CFBadge } from '@/components/ui/CFBadge';
import { Send, RotateCcw, XCircle, AlertTriangle } from 'lucide-react';

interface EmailCampaignProgressProps {
  projectId: string;
  campaign: EmailCampaign;
  onUpdated: (updated: EmailCampaign) => void;
}

export const EmailCampaignProgress: React.FC<EmailCampaignProgressProps> = ({
  projectId,
  campaign,
  onUpdated,
}) => {
  const [loadingAction, setLoadingAction] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (campaign.status !== 'sending') return;

    const interval = setInterval(async () => {
      try {
        const prog = await getCampaignProgress(projectId, campaign.id);
        onUpdated(prog);
      } catch (err) {
        console.error('Error polling campaign progress:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [projectId, campaign.id, campaign.status, onUpdated]);

  const handleStartSend = async () => {
    try {
      setLoadingAction(true);
      setError(null);
      const res = await sendEmailCampaign(projectId, campaign.id);
      onUpdated(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to start email campaign');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleRetryFailed = async () => {
    try {
      setLoadingAction(true);
      setError(null);
      const res = await retryFailedDeliveries(projectId, campaign.id);
      onUpdated(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to retry failed deliveries');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleCancel = async () => {
    try {
      setLoadingAction(true);
      setError(null);
      const res = await cancelEmailCampaign(projectId, campaign.id);
      onUpdated(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to cancel campaign');
    } finally {
      setLoadingAction(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <CFBadge variant="success" dot label="Completed" />;
      case 'completed_with_errors':
        return <CFBadge variant="warning" dot label="Completed with Warnings" />;
      case 'sending':
        return <CFBadge variant="brand" pulse label="Dispatching Emails..." />;
      case 'failed':
        return <CFBadge variant="danger" dot label="Dispatch Failed" />;
      case 'cancelled':
        return <CFBadge variant="neutral" label="Cancelled" />;
      default:
        return <CFBadge variant="neutral" label="Draft" />;
    }
  };

  return (
    <CFCard className="p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-white tracking-tight">{campaign.name}</h3>
            {getStatusBadge(campaign.status)}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Subject: <span className="text-slate-200 font-medium">{campaign.subject}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {campaign.status === 'draft' && (
            <CFButton
              variant="primary"
              onClick={handleStartSend}
              loading={loadingAction}
              icon={<Send className="w-4 h-4" />}
            >
              Start Batch Dispatch
            </CFButton>
          )}

          {campaign.status === 'sending' && (
            <CFButton
              variant="danger"
              size="sm"
              onClick={handleCancel}
              loading={loadingAction}
              icon={<XCircle className="w-4 h-4" />}
            >
              Cancel Sending
            </CFButton>
          )}

          {(campaign.status === 'completed_with_errors' || (campaign.status === 'failed' && campaign.failed_count > 0)) && (
            <CFButton
              variant="secondary"
              size="sm"
              onClick={handleRetryFailed}
              loading={loadingAction}
              icon={<RotateCcw className="w-4 h-4" />}
            >
              Retry {campaign.failed_count} Failed
            </CFButton>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2.5">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1.5">
          <span>Outbound Dispatch Throughput</span>
          <span className="text-white font-mono">{typeof campaign?.progress === 'number' ? `${campaign.progress.toFixed(0)}%` : '0%'}</span>
        </div>
        <div className="w-full bg-slate-900/90 rounded-full h-2.5 overflow-hidden border border-surface-border">
          <div
            className={`h-full transition-all duration-500 ${
              campaign.status === 'completed'
                ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                : campaign.status === 'completed_with_errors'
                ? 'bg-amber-400'
                : campaign.status === 'failed'
                ? 'bg-rose-500'
                : 'bg-gradient-to-r from-brand-primary to-cyan-400 shadow-[0_0_12px_rgba(99,102,241,0.5)]'
            }`}
            style={{ width: `${Math.max(typeof campaign?.progress === 'number' ? campaign.progress : 0, 2)}%` }}
          />
        </div>
      </div>

      {/* Delivery Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1">
        <div className="bg-surface-elevated/60 p-3 rounded-cf-md border border-surface-border text-center">
          <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total</span>
          <span className="text-lg font-bold text-white">{campaign.total_count}</span>
        </div>
        <div className="bg-emerald-950/20 p-3 rounded-cf-md border border-emerald-500/20 text-center">
          <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Delivered</span>
          <span className="text-lg font-bold text-emerald-400">{campaign.sent_count}</span>
        </div>
        <div className="bg-rose-950/20 p-3 rounded-cf-md border border-rose-500/20 text-center">
          <span className="block text-[10px] font-bold text-rose-400 uppercase tracking-wider">Failed</span>
          <span className="text-lg font-bold text-rose-400">{campaign.failed_count}</span>
        </div>
        <div className="bg-indigo-950/20 p-3 rounded-cf-md border border-indigo-500/20 text-center">
          <span className="block text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Pending</span>
          <span className="text-lg font-bold text-indigo-300">{campaign.pending_count}</span>
        </div>
        <div className="bg-surface-elevated/40 p-3 rounded-cf-md border border-surface-border text-center">
          <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Skipped</span>
          <span className="text-lg font-bold text-slate-400">{campaign.skipped_count}</span>
        </div>
      </div>
    </CFCard>
  );
};
