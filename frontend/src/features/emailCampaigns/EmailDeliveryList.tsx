import React, { useState, useEffect } from 'react';
import { EmailDelivery } from '../../types/emailCampaign';
import { listCampaignDeliveries } from '../../services/emailCampaignService';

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
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Sent</span>;
      case 'failed':
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-100 text-rose-800">Failed</span>;
      case 'sending':
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 animate-pulse">Sending</span>;
      case 'skipped':
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-600">Skipped</span>;
      default:
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-600">Pending</span>;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">
        <h4 className="text-base font-bold text-slate-900">Recipient Delivery Logs ({total})</h4>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder="Search email or name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none w-full md:w-56"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
          >
            <option value="">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
            <option value="skipped">Skipped</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
          {error}
        </div>
      )}

      <div className="overflow-x-auto border border-slate-100 rounded-xl">
        <table className="w-full text-left text-xs text-slate-700">
          <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
            <tr>
              <th className="px-4 py-3">Recipient Name</th>
              <th className="px-4 py-3">Recipient Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Attempts</th>
              <th className="px-4 py-3">Sent Timestamp</th>
              <th className="px-4 py-3">Error Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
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
                <tr key={d.id} className="hover:bg-slate-50/50 transition">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {d.recipient_name || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">{d.recipient_email}</td>
                  <td className="px-4 py-3">{renderStatusBadge(d.status)}</td>
                  <td className="px-4 py-3 text-slate-600">{d.attempt_count}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {d.sent_at ? new Date(d.sent_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-rose-600 font-mono text-[11px] max-w-xs truncate" title={d.error_message || ''}>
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
        <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
