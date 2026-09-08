import React, { useState } from 'react';
import { Code, FileText, Eye } from 'lucide-react';

interface EmailComposerProps {
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  availableVariables?: string[];
  onChange: (subject: string, bodyHtml: string, bodyText?: string) => void;
}

const DEFAULT_VARIABLES = [
  'recipient_name',
  'certificate_id',
  'course_name',
  'date',
  'organization_name',
];

export const EmailComposer: React.FC<EmailComposerProps> = ({
  subject,
  bodyHtml,
  bodyText,
  availableVariables = DEFAULT_VARIABLES,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState<'html' | 'text' | 'preview'>('html');

  const insertVariable = (variableName: string, targetField: 'subject' | 'body') => {
    const tag = `{{${variableName}}}`;
    if (targetField === 'subject') {
      onChange(`${subject} ${tag}`, bodyHtml, bodyText);
    } else {
      if (activeTab === 'text') {
        onChange(subject, bodyHtml, `${bodyText || ''} ${tag}`);
      } else {
        onChange(subject, `${bodyHtml} ${tag}`, bodyText);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
          Email Subject Line <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          required
          placeholder="Official Certificate: {{course_name}}"
          value={subject}
          onChange={(e) => onChange(e.target.value, bodyHtml, bodyText)}
          className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
        />
      </div>

      {/* Variable Chips */}
      <div>
        <span className="text-xs font-semibold text-slate-400 mr-2">Insert Dynamic Placeholder:</span>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {availableVariables.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => insertVariable(v, 'body')}
              className="px-2.5 py-1 text-xs font-mono font-medium text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/60 border border-cyan-500/30 rounded-cf-sm transition-all cursor-pointer shadow-sm"
            >
              +{`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      {/* Editor & Preview Tabs */}
      <div className="border border-surface-border rounded-cf-lg overflow-hidden bg-surface-elevated/40">
        <div className="flex items-center justify-between bg-surface-elevated/90 border-b border-surface-border px-3.5 py-2">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('html')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-cf-sm transition-all cursor-pointer ${
                activeTab === 'html'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>HTML Source</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('text')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-cf-sm transition-all cursor-pointer ${
                activeTab === 'text'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Plain Text</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === 'preview' ? 'html' : 'preview')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-cf-sm border transition-all cursor-pointer ${
              activeTab === 'preview'
                ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-sm shadow-cyan-500/30'
                : 'bg-surface-elevated text-slate-300 border-surface-border hover:bg-surface-card'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{activeTab === 'preview' ? 'Exit Preview' : 'Live Preview'}</span>
          </button>
        </div>

        <div className="p-3.5">
          {activeTab === 'html' && (
            <textarea
              required
              rows={8}
              placeholder="<p>Dear {{recipient_name}},</p><p>Congratulations on completing {{course_name}}! Attached is your certificate {{certificate_id}}.</p>"
              value={bodyHtml}
              onChange={(e) => onChange(subject, e.target.value, bodyText)}
              className="w-full font-mono text-xs text-slate-200 bg-surface-base/80 p-3 rounded-cf-md border border-surface-border focus:border-brand-primary focus:outline-none leading-relaxed"
            />
          )}

          {activeTab === 'text' && (
            <textarea
              rows={8}
              placeholder="Dear {{recipient_name}},\n\nCongratulations on completing {{course_name}}! Attached is your certificate {{certificate_id}}."
              value={bodyText || ''}
              onChange={(e) => onChange(subject, bodyHtml, e.target.value)}
              className="w-full font-mono text-xs text-slate-200 bg-surface-base/80 p-3 rounded-cf-md border border-surface-border focus:border-brand-primary focus:outline-none leading-relaxed"
            />
          )}

          {activeTab === 'preview' && (
            <div className="bg-surface-base/90 p-4 rounded-cf-md border border-surface-border space-y-3">
              <div className="text-xs text-slate-400 border-b border-surface-border pb-2">
                <span className="font-semibold text-white">Subject:</span> {subject}
              </div>
              <div
                className="prose prose-invert prose-sm max-w-none text-slate-200 bg-surface-card p-4 rounded-cf-md border border-surface-border min-h-[160px]"
                dangerouslySetInnerHTML={{ __html: bodyHtml || '<p class="text-slate-500 italic">Empty email body</p>' }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
