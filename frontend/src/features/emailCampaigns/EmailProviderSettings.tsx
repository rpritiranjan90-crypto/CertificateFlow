import React, { useState, useEffect } from 'react';
import {
  EmailProviderConfigRequest,
} from '../../types/emailCampaign';

import {
  getEmailProviderConfig,
  saveEmailProviderConfig,
  testEmailProviderConnection,
} from '../../services/emailCampaignService';

interface EmailProviderSettingsProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const EmailProviderSettings: React.FC<EmailProviderSettingsProps> = ({
  projectId,
  isOpen,
  onClose,
  onSaved,
}) => {
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState<EmailProviderConfigRequest>({
    provider_type: 'smtp',
    host: '',
    port: 587,
    username: '',
    password: '',
    use_tls: true,
    from_email: '',
    from_name: '',
    reply_to: '',
    enabled: true,
  });

  const [isExisting, setIsExisting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    loadConfig();
  }, [isOpen, projectId]);

  const loadConfig = async () => {
    try {
      setLoading(true);
      setError(null);
      const cfg = await getEmailProviderConfig(projectId);
      if (cfg) {
        setIsExisting(true);
        setFormData({
          provider_type: cfg.provider_type || 'smtp',
          host: cfg.host,
          port: cfg.port,
          username: cfg.username,
          password: '',
          use_tls: cfg.use_tls,
          from_email: cfg.from_email,
          from_name: cfg.from_name || '',
          reply_to: cfg.reply_to || '',
          enabled: cfg.enabled,
        });
        setTestEmail(cfg.from_email);
      } else {
        setIsExisting(false);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load SMTP settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      setSuccessMsg(null);
      await saveEmailProviderConfig(projectId, formData);
      setSuccessMsg('SMTP provider settings saved successfully.');
      setIsExisting(true);
      if (onSaved) onSaved();
    } catch (err: any) {
      setError(err?.message || 'Failed to save SMTP settings');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!testEmail || !testEmail.includes('@')) {
      setError('Please provide a valid test recipient email address');
      return;
    }
    try {
      setTesting(true);
      setTestResult(null);
      setError(null);
      const res = await testEmailProviderConnection(projectId, { test_recipient: testEmail });
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ success: false, message: err?.message || 'SMTP test failed' });
    } finally {
      setTesting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 border border-slate-100 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">SMTP Email Provider Settings</h2>
            <p className="text-sm text-slate-500">Configure outbound email delivery for certificates</p>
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

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                SMTP Host <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="smtp.mailtrap.io or smtp.gmail.com"
                value={formData.host}
                onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                SMTP Port <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                placeholder="587, 465, or 25"
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) || 587 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Username / Account <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="smtp-user@domain.com"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Password / App Key {isExisting && <span className="text-slate-400 font-normal">(Leave blank to keep current)</span>}
              </label>
              <input
                type="password"
                placeholder={isExisting ? '••••••••••••' : 'Enter password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                From Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="certificates@university.edu"
                value={formData.from_email}
                onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                From Name
              </label>
              <input
                type="text"
                placeholder="Awards Committee"
                value={formData.from_name || ''}
                onChange={(e) => setFormData({ ...formData, from_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={formData.use_tls}
                onChange={(e) => setFormData({ ...formData, use_tls: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              Enable TLS / STARTTLS
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={formData.enabled}
                onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              Provider Active
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </form>

        {isExisting && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-2">Test SMTP Connection</h3>
            <p className="text-xs text-slate-500 mb-3">Send a test email to verify credentials.</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="recipient@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition disabled:opacity-50"
              >
                {testing ? 'Testing...' : 'Send Test'}
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-3 p-3 text-xs rounded-xl border ${
                  testResult.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {testResult.message}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
