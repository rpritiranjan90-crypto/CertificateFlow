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
import { EmailComposer } from './EmailComposer';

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 border border-slate-100 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Create Email Campaign</h2>
            <p className="text-sm text-slate-500">
              Step {step} of 3: {step === 1 ? 'Dataset & Recipients' : step === 2 ? 'Compose Message' : 'Preview & Launch'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
            {error}
          </div>
        )}

        {/* STEP 1: Basic Config & Dataset */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Campaign Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Annual Graduation 2026 Distribution"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Recipient Dataset <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedDatasetId}
                  onChange={(e) => setSelectedDatasetId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                >
                  {validatedDatasets.length === 0 ? (
                    <option value="">No validated datasets found</option>
                  ) : (
                    validatedDatasets.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.row_count} rows)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Certificate Template
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                >
                  <option value="">All Project Certificates</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Recipient Email Column <span className="text-rose-500">*</span>
              </label>
              <select
                value={emailColumn}
                onChange={(e) => setEmailColumn(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
              >
                {emailHeaders.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-400 mt-1">
                This column will provide the destination email address for each recipient row.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!campaignName.trim() || !selectedDatasetId || !emailColumn) {
                    setError('Please fill in all required fields.');
                    return;
                  }
                  setError(null);
                  setStep(2);
                }}
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition"
              >
                Next: Compose Message →
              </button>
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

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleNextToPreview}
                disabled={loading}
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {loading ? 'Generating Preview...' : 'Next: Preview & Review →'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Preview & Confirm */}
        {step === 3 && previewData && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm space-y-2">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">To Sample Recipient:</span>
                <span className="font-semibold text-slate-900">{previewData.recipient_email} ({previewData.recipient_name})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Rendered Subject:</span>
                <span className="font-semibold text-slate-900">{previewData.subject}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Attachment:</span>
                <span className="font-mono text-xs text-blue-600 font-semibold">{previewData.attachment_filename || 'Certificate attachment'}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Sample Email Body Preview
              </label>
              <div
                className="prose prose-sm max-w-none text-slate-800 bg-white p-4 rounded-xl border border-slate-200 max-h-60 overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: previewData.body_html }}
              />
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
              >
                ← Back to Edit
              </button>
              <button
                type="button"
                onClick={handleCreate}
                disabled={loading}
                className="px-6 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition disabled:opacity-50"
              >
                {loading ? 'Creating Campaign...' : 'Create Campaign Draft'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
