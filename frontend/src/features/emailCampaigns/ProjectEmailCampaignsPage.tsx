import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchApi } from '../../services/api';
import { Project } from '../../types/project';
import {
  EmailCampaign,
  EmailProviderConfig,
} from '../../types/emailCampaign';
import {
  listEmailCampaigns,
  getEmailProviderConfig,
  deleteEmailCampaign,
} from '../../services/emailCampaignService';
import { EmailProviderSettings } from './EmailProviderSettings';
import { CreateEmailCampaignDialog } from './CreateEmailCampaignDialog';
import { EmailCampaignProgress } from './EmailCampaignProgress';
import { EmailDeliveryList } from './EmailDeliveryList';

export const ProjectEmailCampaignsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();


  const [project, setProject] = useState<Project | null>(null);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<EmailCampaign | null>(null);
  const [providerConfig, setProviderConfig] = useState<EmailProviderConfig | null>(null);

  const [datasets, setDatasets] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!projectId) return;
    loadAllData();
  }, [projectId]);

  const loadAllData = async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      setError(null);

      // Load project details
      const proj = await fetchApi<Project>(`/api/v1/projects/${projectId}`);
      setProject(proj);

      // Load provider config
      const prov = await getEmailProviderConfig(projectId);
      setProviderConfig(prov);

      // Load campaigns
      const campRes = await listEmailCampaigns(projectId);
      setCampaigns(campRes.campaigns);
      if (campRes.campaigns.length > 0) {
        setSelectedCampaign(campRes.campaigns[0]);
      } else {
        setSelectedCampaign(null);
      }

      // Load datasets & templates for campaign creation wizard
      const dsRes = await fetchApi<any>(`/api/v1/projects/${projectId}/datasets`);
      setDatasets(dsRes.datasets || dsRes || []);

      const tmplRes = await fetchApi<any>(`/api/v1/projects/${projectId}/templates`);
      setTemplates(tmplRes.templates || tmplRes || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load email campaign data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (!projectId) return;
    if (!window.confirm('Are you sure you want to delete this campaign? (Generated certificates will NOT be deleted)')) {
      return;
    }
    try {
      await deleteEmailCampaign(projectId, campaignId);
      const updated = campaigns.filter((c) => c.id !== campaignId);
      setCampaigns(updated);
      if (selectedCampaign?.id === campaignId) {
        setSelectedCampaign(updated.length > 0 ? updated[0] : null);
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to delete campaign');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="text-slate-500 hover:text-slate-800 text-sm font-semibold transition"
            >
              ← Dashboard
            </Link>
            <span className="text-slate-300">/</span>
            <h1 className="text-lg font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
              {project?.name || 'Loading Project...'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition flex items-center gap-1.5"
            >
              ⚙️ SMTP Settings
              {providerConfig?.enabled && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" title="SMTP Active" />
              )}
            </button>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition"
            >
              + Create Campaign
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-8 border-t border-slate-100">
          <Link
            to={`/projects/${projectId}/templates`}
            className="py-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            Templates
          </Link>
          <Link
            to={`/projects/${projectId}/datasets`}
            className="py-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            Datasets & Validation
          </Link>
          <Link
            to={`/projects/${projectId}/certificates`}
            className="py-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            Certificates
          </Link>
          <span className="py-3 text-sm font-bold text-blue-600 border-b-2 border-blue-600">
            Email Campaigns
          </span>
          <Link
            to={`/projects/${projectId}/analytics`}
            className="py-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            Analytics
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">
            {error}
          </div>
        )}

        {/* Provider Warning if not configured */}
        {!loading && !providerConfig?.enabled && (
          <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">⚠️</span>
              <span>
                <strong>SMTP Provider not configured.</strong> Outbound email delivery requires SMTP server settings.
              </span>
            </div>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-3 py-1 text-xs font-bold text-amber-900 bg-amber-200 hover:bg-amber-300 rounded-lg transition"
            >
              Configure SMTP
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-400">Loading email campaigns...</div>
        ) : campaigns.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center max-w-xl mx-auto shadow-sm my-8 space-y-4">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-2xl mx-auto">
              ✉️
            </div>
            <h3 className="text-xl font-bold text-slate-900">No Email Campaigns Yet</h3>
            <p className="text-sm text-slate-500">
              Create an email campaign to send personalized certificates to your verified dataset recipients.
            </p>
            <div className="pt-2">
              <button
                onClick={() => setIsCreateOpen(true)}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition"
              >
                + Create First Campaign
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Campaign Sidebar List */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3 lg:col-span-1 h-fit">
              <div className="flex justify-between items-center px-1 pb-2 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Campaigns ({campaigns.length})
                </h3>
              </div>

              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCampaign(c)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                      selectedCampaign?.id === c.id
                        ? 'bg-blue-50/70 border-blue-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-bold text-sm text-slate-900 line-clamp-1">{c.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCampaign(c.id);
                        }}
                        className="text-slate-300 hover:text-rose-500 text-xs p-0.5"
                        title="Delete campaign"
                      >
                        🗑️
                      </button>
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-500 mt-2">
                      <span>{c.total_count} recipients</span>
                      <span
                        className={`font-semibold capitalize ${
                          c.status === 'completed'
                            ? 'text-emerald-600'
                            : c.status === 'completed_with_errors'
                            ? 'text-amber-600'
                            : c.status === 'failed'
                            ? 'text-rose-600'
                            : c.status === 'sending'
                            ? 'text-blue-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {c.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Campaign Details */}
            <div className="lg:col-span-2 space-y-6">
              {selectedCampaign && (
                <>
                  <EmailCampaignProgress
                    projectId={projectId!}
                    campaign={selectedCampaign}
                    onUpdated={(updated) => {
                      setSelectedCampaign(updated);
                      setCampaigns((prev) =>
                        prev.map((c) => (c.id === updated.id ? updated : c))
                      );
                    }}
                  />

                  <EmailDeliveryList
                    projectId={projectId!}
                    campaignId={selectedCampaign.id}
                  />
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Dialogs */}
      {projectId && (
        <>
          <EmailProviderSettings
            projectId={projectId}
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            onSaved={() => loadAllData()}
          />

          <CreateEmailCampaignDialog
            projectId={projectId}
            datasets={datasets}
            templates={templates}
            isOpen={isCreateOpen}
            onClose={() => setIsCreateOpen(false)}
            onCreated={() => loadAllData()}
          />
        </>
      )}
    </div>
  );
};
