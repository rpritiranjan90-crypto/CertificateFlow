import React, { useState, useEffect } from 'react';
import { EmailDelivery } from '../../types/emailCampaign';
import { listCampaignDeliveries } from '../../services/emailCampaignService';
import { CFCard } from '@/components/ui/CFCard';
import { CFBadge } from '@/components/ui/CFBadge';
import { Search, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';

interface EmailDeliveryListProps {
  projectId: string;
  campaignId: string;
}

export const EmailDeliveryList: React.FC<EmailDeliveryListProps> = ({
  projectId,
  campaignId,
}) => {
  const [deliveries, setDeliveries] = useState<EmailDelivery[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);
  const [total, setTotal] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    loadDeliveries();
  }, [projectId, campaignId, page, statusFilter, search]);

  const loadDeliveries = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await listCampaignDeliveries(
        projectId,
        campaignId,
        page,
        pageSize,
        statusFilter || undefined,
        search || undefined
      );
      setDeliveries(res.deliveries);
      setTotal(res.total);
    } catch (err: any) {
      setError(err?.message || 'Failed to load delivery logs');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <CFBadge variant="success" size="sm" dot label="Sent" />;
      case 'failed':
        return <CFBadge variant="danger" size="sm" dot label="Failed" />;
      case 'sending':
        return <CFBadge variant="brand" size="sm" pulse label="Sending" />;
      case 'skipped':
        return <CFBadge variant="warning" size="sm" label="Skipped" />;
      default:
        return <CFBadge variant="neutral" size="sm" label="Pending" />;
    }
  };

  return (
    <CFCard className="p-6 space-y-4">
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">
        <h4 className="text-sm font-bold text-white uppercase tracking-wider">
          Recipient Delivery Logs ({total})
        </h4>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search recipient..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-xs text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-xs text-white focus:border-brand-primary focus:outline-none"
          >
            <option value="" className="bg-slate-900 text-white">All Statuses</option>
            <option value="sent" className="bg-slate-900 text-white">Sent</option>
            <option value="failed" className="bg-slate-900 text-white">Failed</option>
            <option value="pending" className="bg-slate-900 text-white">Pending</option>
            <option value="skipped" className="bg-slate-900 text-white">Skipped</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2.5">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-x-auto border border-surface-border rounded-cf-md">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-surface-elevated/90 text-slate-400 font-semibold border-b border-surface-border">
            <tr>
              <th className="px-4 py-3">Recipient Name</th>
              <th className="px-4 py-3">Recipient Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Attempts</th>
              <th className="px-4 py-3">Sent Timestamp</th>
              <th className="px-4 py-3">Error Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Loading delivery logs...
                </td>
              </tr>
            ) : deliveries.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  No recipient deliveries match the current filter.
                </td>
              </tr>
            ) : (
              deliveries.map((d) => (
                <tr key={d.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3 font-semibold text-white">
                    {d.recipient_name || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">{d.recipient_email}</td>
                  <td className="px-4 py-3">{renderStatusBadge(d.status)}</td>
                  <td className="px-4 py-3 text-slate-400">{d.attempt_count}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {d.sent_at ? new Date(d.sent_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-rose-400 font-mono text-[11px] max-w-xs truncate" title={d.error_message || ''}>
                    {d.error_code ? `[${d.error_code}] ${d.error_message}` : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-cf-sm bg-surface-elevated hover:bg-surface-card border border-surface-border text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-cf-sm bg-surface-elevated hover:bg-surface-card border border-surface-border text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </CFCard>
  );
};
