import React, { useState, useEffect } from 'react';
import {
  CreateEmailCampaignRequest,
  EmailPreviewResponse,
} from '../../types/emailCampaign';
import {
  createEmailCampaign,
  previewEmailCampaign,
  getEmailColumnSuggestions,
} from '../../services/emailCampaignService';
import { CFModal } from '@/components/ui/CFModal';
import { CFButton } from '@/components/ui/CFButton';
import { EmailComposer } from './EmailComposer';
import { AlertTriangle, ArrowRight, ArrowLeft, Send } from 'lucide-react';

interface DatasetSummary {
  id: string;
  name: string;
  headers: string[];
  status: string;
  row_count: number;
}

interface TemplateSummary {
  id: string;
  name: string;
}

interface CreateEmailCampaignDialogProps {
  projectId: string;
  datasets: DatasetSummary[];
  templates: TemplateSummary[];
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export const CreateEmailCampaignDialog: React.FC<CreateEmailCampaignDialogProps> = ({
  projectId,
  datasets,
  templates,
  isOpen,
  onClose,
  onCreated,
}) => {
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [campaignName, setCampaignName] = useState('');
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [emailColumn, setEmailColumn] = useState('');
  const [subject, setSubject] = useState('Official Certificate of Completion: {{course_name}}');
  const [bodyHtml, setBodyHtml] = useState(
    '<p>Dear {{recipient_name}},</p><p>Congratulations on completing your program! Attached is your official certificate (ID: {{certificate_id}}).</p><p>Best regards,<br/>Awards Committee</p>'
  );
  const [bodyText, setBodyText] = useState(
    'Dear {{recipient_name}},\n\nCongratulations on completing your program! Attached is your official certificate (ID: {{certificate_id}}).\n\nBest regards,\nAwards Committee'
  );

  const [emailHeaders, setEmailHeaders] = useState<string[]>([]);
  const [previewData, setPreviewData] = useState<EmailPreviewResponse | null>(null);

  const validatedDatasets = datasets.filter(
    (d) => d.status === 'validated' || d.status === 'error'
  );

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setError(null);
      return;
    }
    if (validatedDatasets.length > 0 && !selectedDatasetId) {
      setSelectedDatasetId(validatedDatasets[0].id);
    }
    if (templates.length > 0 && !selectedTemplateId) {
      setSelectedTemplateId(templates[0].id);
    }
  }, [isOpen, validatedDatasets, templates]);

  useEffect(() => {
    if (!selectedDatasetId) return;
    loadDatasetColumns(selectedDatasetId);
  }, [selectedDatasetId]);

  const loadDatasetColumns = async (dsId: string) => {
    try {
      const res = await getEmailColumnSuggestions(projectId, dsId);
      setEmailHeaders(res.all_headers);
      if (res.suggested_column) {
        setEmailColumn(res.suggested_column);
      } else if (res.all_headers.length > 0) {
        setEmailColumn(res.all_headers[0]);
      }
    } catch {
      const ds = datasets.find((d) => d.id === dsId);
      if (ds) {
        setEmailHeaders(ds.headers);
        if (ds.headers.length > 0) setEmailColumn(ds.headers[0]);
      }
    }
  };

  const handleNextToPreview = async () => {
    if (!campaignName.trim()) {
      setError('Please provide a campaign name.');
      return;
    }
    if (!selectedDatasetId) {
      setError('Please select a dataset.');
      return;
    }
    if (!emailColumn) {
      setError('Please select a recipient email column.');
      return;
    }
    if (!subject.trim() || !bodyHtml.trim()) {
      setError('Please compose email subject and body.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const prev = await previewEmailCampaign(projectId, {
        dataset_id: selectedDatasetId,
        template_id: selectedTemplateId || undefined,
        recipient_email_column: emailColumn,
        subject,
        body_html: bodyHtml,
        body_text: bodyText,
        row_index: 0,
      });
      setPreviewData(prev);
      setStep(3); // Go to Preview/Confirm step
    } catch (err: any) {
      setError(err?.message || 'Failed to generate email preview.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload: CreateEmailCampaignRequest = {
        name: campaignName.trim(),
        dataset_id: selectedDatasetId,
        template_id: selectedTemplateId || null,
        recipient_email_column: emailColumn,
        subject: subject.trim(),
        body_html: bodyHtml.trim(),
        body_text: bodyText?.trim() || undefined,
      };

      await createEmailCampaign(projectId, payload);
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create campaign draft.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <CFModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Email Campaign"
      subtitle={`Step ${step} of 3: ${
        step === 1 ? 'Dataset & Recipients' : step === 2 ? 'Compose Message' : 'Preview & Launch'
      }`}
      maxWidth="xl"
    >
      <div className="space-y-6">
        {/* Step Indicator Pills */}
        <div className="flex items-center space-x-2">
          {[
            { num: 1, label: 'Recipients' },
            { num: 2, label: 'Composer' },
            { num: 3, label: 'Preview & Confirm' },
          ].map((s) => (
            <div
              key={s.num}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
                step === s.num
                  ? 'bg-brand-primary text-white shadow-sm shadow-brand-primary/30'
                  : step > s.num
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-surface-elevated/60 text-slate-400 border border-surface-border'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-black/30 flex items-center justify-center text-[10px]">
                {s.num}
              </span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="p-3.5 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Basic Config & Dataset */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Campaign Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Annual Graduation 2026 Distribution"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                  Recipient Dataset <span className="text-rose-400">*</span>
                </label>
                <select
                  value={selectedDatasetId}
                  onChange={(e) => setSelectedDatasetId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white focus:border-brand-primary focus:outline-none transition-colors"
                >
                  {validatedDatasets.length === 0 ? (
                    <option value="">No validated datasets found</option>
                  ) : (
                    validatedDatasets.map((d) => (
                      <option key={d.id} value={d.id} className="bg-slate-900 text-white">
                        {d.name} ({d.row_count} rows)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                  Certificate Template
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white focus:border-brand-primary focus:outline-none transition-colors"
                >
                  <option value="" className="bg-slate-900 text-white">All Project Certificates</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Recipient Email Column <span className="text-rose-400">*</span>
              </label>
              <select
                value={emailColumn}
                onChange={(e) => setEmailColumn(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white focus:border-brand-primary focus:outline-none transition-colors"
              >
                {emailHeaders.map((h) => (
                  <option key={h} value={h} className="bg-slate-900 text-white">
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">
                This spreadsheet header will provide the destination email address for each recipient row.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-surface-border">
              <CFButton
                type="button"
                variant="ghost"
                onClick={onClose}
              >
                Cancel
              </CFButton>
              <CFButton
                type="button"
                variant="primary"
                onClick={() => {
                  if (!campaignName.trim() || !selectedDatasetId || !emailColumn) {
                    setError('Please fill in all required fields.');
                    return;
                  }
                  setError(null);
                  setStep(2);
                }}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Next: Compose Message
              </CFButton>
            </div>
          </div>
        )}

        {/* STEP 2: Email Composer */}
        {step === 2 && (
          <div className="space-y-4">
            <EmailComposer
              subject={subject}
              bodyHtml={bodyHtml}
              bodyText={bodyText}
              availableVariables={emailHeaders}
              onChange={(s, h, t) => {
                setSubject(s);
                setBodyHtml(h);
                setBodyText(t || '');
              }}
            />

            <div className="flex justify-between items-center pt-4 border-t border-surface-border">
              <CFButton
                type="button"
                variant="ghost"
                onClick={() => setStep(1)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </CFButton>
              <CFButton
                type="button"
                variant="primary"
                onClick={handleNextToPreview}
                loading={loading}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Next: Preview & Review
              </CFButton>
            </div>
          </div>
        )}

        {/* STEP 3: Preview & Confirm */}
        {step === 3 && previewData && (
          <div className="space-y-4">
            <div className="bg-surface-elevated/80 p-4 rounded-cf-md border border-surface-border text-xs space-y-2.5">
              <div className="flex justify-between border-b border-surface-border pb-2">
                <span className="text-slate-400 font-medium">To Sample Recipient:</span>
                <span className="font-semibold text-white">{previewData.recipient_email} ({previewData.recipient_name})</span>
              </div>
              <div className="flex justify-between border-b border-surface-border pb-2">
                <span className="text-slate-400 font-medium">Rendered Subject:</span>
                <span className="font-semibold text-white">{previewData.subject}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Attachment:</span>
                <span className="font-mono text-cyan-300 font-semibold">{previewData.attachment_filename || 'Certificate attachment'}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Sample Email Body Preview
              </label>
              <div
                className="prose prose-sm max-w-none text-slate-200 bg-surface-elevated/50 p-4 rounded-cf-md border border-surface-border max-h-60 overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: previewData.body_html }}
              />
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-surface-border">
              <CFButton
                type="button"
                variant="ghost"
                onClick={() => setStep(2)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back to Edit
              </CFButton>
              <CFButton
                type="button"
                variant="primary"
                onClick={handleCreate}
                loading={loading}
                icon={<Send className="w-4 h-4" />}
              >
                Create Campaign Draft
              </CFButton>
            </div>
          </div>
        )}
      </div>
    </CFModal>
  );
};
