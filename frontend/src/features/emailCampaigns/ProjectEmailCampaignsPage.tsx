import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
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
import { ProjectTabBar } from '@/components/layout/ProjectTabBar';
import {
  CFCard,
  CFButton,
  CFBadge,
  CFPageHeader,
  CFEmptyState,
  CFSkeleton,
} from '@/components/ui';
import {
  Mail,
  Settings,
  Plus,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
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

  const getCampaignStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <CFBadge variant="success" dot label="Completed" />;
      case 'completed_with_errors':
        return <CFBadge variant="warning" dot label="Warnings" />;
      case 'failed':
        return <CFBadge variant="danger" dot label="Failed" />;
      case 'sending':
        return <CFBadge variant="brand" pulse label="Sending" />;
      default:
        return <CFBadge variant="neutral" label="Draft" />;
    }
  };

  return (
    <div className="min-h-screen bg-surface-base text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      {/* Project Navigation Tab Bar */}
      {projectId && (
        <ProjectTabBar
          projectId={projectId}
          currentTab="email-campaigns"
          projectName={project?.name}
        />
      )}

      {/* Page Header */}
      <CFPageHeader
        title="Email Campaigns & Dispatch"
        description={`Configure SMTP servers and dispatch personalized certificates via bulk email campaigns for ${
          project?.name || 'this project'
        }.`}
        breadcrumbs={[
          { label: 'Projects', href: '/dashboard' },
          { label: project?.name || 'Project', href: `/projects/${projectId}/certificates` },
          { label: 'Email Campaigns' },
        ]}
        actions={
          <div className="flex items-center space-x-3">
            <CFButton
              variant="secondary"
              onClick={() => setIsSettingsOpen(true)}
              icon={<Settings className="w-4 h-4" />}
            >
              SMTP Settings
              {providerConfig?.enabled && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] ml-1" />
              )}
            </CFButton>

            <CFButton
              variant="primary"
              onClick={() => setIsCreateOpen(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              Create Campaign
            </CFButton>
          </div>
        }
      />

      {/* Main Content Body */}
      <div className="mt-6 space-y-6">
        {error && (
          <div className="p-4 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Provider Warning Banner if SMTP not configured */}
        {!loading && !providerConfig?.enabled && (
          <div className="p-4 rounded-cf-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <span>
                <strong>SMTP Server Not Configured:</strong> Outbound email delivery requires SMTP server credentials.
              </span>
            </div>
            <CFButton
              variant="secondary"
              size="sm"
              onClick={() => setIsSettingsOpen(true)}
            >
              Configure SMTP
            </CFButton>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <CFSkeleton variant="card" height={320} className="lg:col-span-1" />
            <div className="lg:col-span-2 space-y-4">
              <CFSkeleton variant="card" height={160} />
              <CFSkeleton variant="card" height={240} />
            </div>
          </div>
        ) : campaigns.length === 0 ? (
          <CFEmptyState
            icon={<Mail className="w-8 h-8" />}
            title="No Email Campaigns Created Yet"
            description="Create an email campaign to dispatch personalized certificate attachments and verification tokens to your verified dataset recipients."
            action={
              <CFButton
                variant="primary"
                onClick={() => setIsCreateOpen(true)}
                icon={<Plus className="w-4 h-4" />}
              >
                Create First Campaign
              </CFButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Campaign Sidebar List */}
            <CFCard className="p-4 space-y-3 lg:col-span-1 h-fit">
              <div className="flex justify-between items-center px-1 pb-3 border-b border-surface-border">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Campaigns ({campaigns.length})
                </h3>
              </div>

              <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
                {campaigns.map((c) => {
                  const isSelected = selectedCampaign?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedCampaign(c)}
                      className={`p-3.5 rounded-cf-md border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-brand-primary/15 border-brand-primary/40 shadow-sm'
                          : 'bg-surface-elevated/40 border-surface-border hover:border-white/20'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-bold text-sm text-white line-clamp-1">{c.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCampaign(c.id);
                          }}
                          className="text-slate-400 hover:text-rose-400 text-xs p-1 rounded hover:bg-rose-500/10 transition-colors"
                          title="Delete campaign"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex justify-between items-center text-xs text-slate-400 mt-2.5 pt-2 border-t border-surface-border/50">
                        <span>{c.total_count} recipients</span>
                        {getCampaignStatusBadge(c.status)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CFCard>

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
      </div>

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
export default ProjectEmailCampaignsPage;
