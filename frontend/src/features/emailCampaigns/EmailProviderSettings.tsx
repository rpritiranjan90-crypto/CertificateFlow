import React, { useState, useEffect } from 'react';
import {
  EmailProviderConfigRequest,
} from '../../types/emailCampaign';

import {
  getEmailProviderConfig,
  saveEmailProviderConfig,
  testEmailProviderConnection,
} from '../../services/emailCampaignService';
import { CFModal } from '@/components/ui/CFModal';
import { CFButton } from '@/components/ui/CFButton';
import { CheckCircle, AlertTriangle, Send } from 'lucide-react';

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

  return (
    <CFModal
      isOpen={isOpen}
      onClose={onClose}
      title="SMTP Email Provider Settings"
      subtitle="Configure outbound encrypted email delivery for certificate campaigns"
      maxWidth="lg"
    >
      <div className="space-y-6">
        {error && (
          <div className="p-3.5 rounded-cf-md bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-cf-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2.5">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                SMTP Host <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="smtp.mailtrap.io or smtp.gmail.com"
                value={formData.host}
                onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                SMTP Port <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                required
                placeholder="587, 465, or 25"
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) || 587 })}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Username / Account <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="smtp-user@domain.com"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Password / App Key {isExisting && <span className="text-slate-500 font-normal">(Leave blank to keep current)</span>}
              </label>
              <input
                type="password"
                placeholder={isExisting ? '••••••••••••' : 'Enter password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                From Email <span className="text-rose-400">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="certificates@university.edu"
                value={formData.from_email}
                onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                From Display Name
              </label>
              <input
                type="text"
                placeholder="Awards Committee"
                value={formData.from_name || ''}
                onChange={(e) => setFormData({ ...formData, from_name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-sm text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-300 font-medium">
              <input
                type="checkbox"
                checked={formData.use_tls}
                onChange={(e) => setFormData({ ...formData, use_tls: e.target.checked })}
                className="rounded border-surface-border bg-surface-elevated text-brand-primary focus:ring-brand-primary h-4 w-4"
              />
              Enable TLS / STARTTLS
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-300 font-medium">
              <input
                type="checkbox"
                checked={formData.enabled}
                onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                className="rounded border-surface-border bg-surface-elevated text-brand-primary focus:ring-brand-primary h-4 w-4"
              />
              Provider Active
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-surface-border">
            <CFButton
              type="button"
              variant="ghost"
              onClick={onClose}
            >
              Close
            </CFButton>
            <CFButton
              type="submit"
              variant="primary"
              loading={loading}
            >
              Save Configuration
            </CFButton>
          </div>
        </form>

        {isExisting && (
          <div className="mt-6 pt-6 border-t border-surface-border">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Test Outbound Delivery</h3>
            <p className="text-xs text-slate-400 mb-3">Send a test dispatch email to verify SMTP handshake credentials.</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="recipient@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-surface-elevated/70 border border-surface-border rounded-cf-md text-xs text-white placeholder-slate-500 focus:border-brand-primary focus:outline-none"
              />
              <CFButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleTestConnection}
                loading={testing}
                icon={<Send className="w-3.5 h-3.5" />}
              >
                Send Test
              </CFButton>
            </div>

            {testResult && (
              <div
                className={`mt-3 p-3 text-xs rounded-cf-md border ${
                  testResult.success
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                }`}
              >
                {testResult.message}
              </div>
            )}
          </div>
        )}
      </div>
    </CFModal>
  );
};
