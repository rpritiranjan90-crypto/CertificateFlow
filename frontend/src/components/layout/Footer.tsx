import React from 'react';
import { Lock, ShieldCheck, Cpu } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-surface-border bg-surface-app py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          {/* Project & College info */}
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-200">CertificateFlow</span>
            <span>•</span>
            <span>College Minor Project 2</span>
            <span>•</span>
            <span className="text-slate-500">Phase 1 (Foundation)</span>
          </div>

          {/* Security & System badges */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Argon2id & Encrypted Secrets</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero-Leak Logging</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-sky-400" />
              <span>FastAPI + React 18</span>
            </div>
          </div>

          {/* Copyright / Status */}
          <div className="text-slate-500">
            © 2026 CertificateFlow. Open & Modular Architecture.
          </div>
        </div>
      </div>
    </footer>
  );
};
