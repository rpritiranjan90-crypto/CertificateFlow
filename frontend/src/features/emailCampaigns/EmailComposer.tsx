import React, { useState } from 'react';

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
        <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
          Email Subject Line <span className="text-rose-500">*</span>
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Official Certificate: {{course_name}}"
            value={subject}
            onChange={(e) => onChange(e.target.value, bodyHtml, bodyText)}
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Variable Chips */}
      <div>
        <span className="text-xs font-semibold text-slate-500 mr-2">Insert Variable:</span>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {availableVariables.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => insertVariable(v, 'body')}
              className="px-2.5 py-1 text-xs font-mono font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
            >
              +{`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      {/* Editor & Preview Tabs */}
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between bg-slate-50 border-b border-slate-200 px-3 py-2">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('html')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                activeTab === 'html'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              HTML Content
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('text')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                activeTab === 'text'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Plain Text Fallback
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === 'preview' ? 'html' : 'preview')}
            className={`px-3 py-1 text-xs font-semibold rounded-md border transition ${
              activeTab === 'preview'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {activeTab === 'preview' ? 'Edit Mode' : 'Live Preview'}
          </button>
        </div>

        <div className="p-3">
          {activeTab === 'html' && (
            <textarea
              required
              rows={8}
              placeholder="<p>Dear {{recipient_name}},</p><p>Congratulations on completing {{course_name}}! Attached is your certificate {{certificate_id}}.</p>"
              value={bodyHtml}
              onChange={(e) => onChange(subject, e.target.value, bodyText)}
              className="w-full font-mono text-xs text-slate-800 p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          )}

          {activeTab === 'text' && (
            <textarea
              rows={8}
              placeholder="Dear {{recipient_name}},\n\nCongratulations on completing {{course_name}}! Attached is your certificate {{certificate_id}}."
              value={bodyText || ''}
              onChange={(e) => onChange(subject, bodyHtml, e.target.value)}
              className="w-full font-mono text-xs text-slate-800 p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          )}

          {activeTab === 'preview' && (
            <div className="bg-slate-50/50 p-4 rounded-lg border border-slate-100">
              <div className="text-xs font-bold text-slate-500 mb-2">Subject: {subject}</div>
              <div
                className="prose prose-sm max-w-none text-slate-800 bg-white p-4 rounded-lg border border-slate-200"
                dangerouslySetInnerHTML={{ __html: bodyHtml || '<p className="text-slate-400">Empty email body</p>' }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
