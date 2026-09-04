import React, { useEffect, useState } from 'react';
import { EmailCampaign } from '../../types/emailCampaign';
import {
  getCampaignProgress,
  sendEmailCampaign,
  retryFailedDeliveries,
  cancelEmailCampaign,
} from '../../services/emailCampaignService';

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
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Completed</span>;
      case 'completed_with_errors':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">Completed with Errors</span>;
      case 'sending':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 animate-pulse">Sending...</span>;
      case 'failed':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-800">Failed</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700">Draft</span>;
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-slate-900">{campaign.name}</h3>
            {getStatusBadge(campaign.status)}
          </div>
          <p className="text-sm text-slate-500 mt-0.5">Subject: {campaign.subject}</p>
        </div>

        <div className="flex items-center gap-2">
          {campaign.status === 'draft' && (
            <button
              onClick={handleStartSend}
              disabled={loadingAction}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {loadingAction ? 'Starting...' : 'Send Campaign'}
            </button>
          )}

          {campaign.status === 'sending' && (
            <button
              onClick={handleCancel}
              disabled={loadingAction}
              className="px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition disabled:opacity-50"
            >
              Cancel Sending
            </button>
          )}

          {(campaign.status === 'completed_with_errors' || (campaign.status === 'failed' && campaign.failed_count > 0)) && (
            <button
              onClick={handleRetryFailed}
              disabled={loadingAction}
              className="px-4 py-2 text-sm font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition disabled:opacity-50"
            >
              {loadingAction ? 'Retrying...' : `Retry ${campaign.failed_count} Failed`}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
          {error}
        </div>
      )}

      {/* Progress Bar */}
      <div>
        <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
          <span>Delivery Progress</span>
          <span>{campaign.progress.toFixed(0)}%</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              campaign.status === 'completed'
                ? 'bg-emerald-500'
                : campaign.status === 'completed_with_errors'
                ? 'bg-amber-500'
                : campaign.status === 'failed'
                ? 'bg-rose-500'
                : 'bg-blue-600'
            }`}
            style={{ width: `${Math.max(campaign.progress, 2)}%` }}
          />
        </div>
      </div>

      {/* Delivery Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
          <span className="block text-xs font-bold text-slate-500 uppercase">Total</span>
          <span className="text-xl font-bold text-slate-900">{campaign.total_count}</span>
        </div>
        <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 text-center">
          <span className="block text-xs font-bold text-emerald-600 uppercase">Sent</span>
          <span className="text-xl font-bold text-emerald-700">{campaign.sent_count}</span>
        </div>
        <div className="bg-rose-50/60 p-3 rounded-xl border border-rose-100 text-center">
          <span className="block text-xs font-bold text-rose-600 uppercase">Failed</span>
          <span className="text-xl font-bold text-rose-700">{campaign.failed_count}</span>
        </div>
        <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100 text-center">
          <span className="block text-xs font-bold text-blue-600 uppercase">Pending</span>
          <span className="text-xl font-bold text-blue-700">{campaign.pending_count}</span>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
          <span className="block text-xs font-bold text-slate-400 uppercase">Skipped</span>
          <span className="text-xl font-bold text-slate-600">{campaign.skipped_count}</span>
        </div>
      </div>
    </div>
  );
};
