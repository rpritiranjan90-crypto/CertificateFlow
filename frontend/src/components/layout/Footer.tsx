import React from 'react';
import { Lock, ShieldCheck, Cpu, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-surface-border bg-surface-card/60 backdrop-blur-md py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-400">
          {/* Brand & Context */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <Award className="w-4 h-4 text-brand-primary" />
              <span className="font-bold text-slate-200">CertificateFlow</span>
            </div>
            <span className="text-slate-600">•</span>
            <span>Enterprise-Grade Certificate Engine</span>
            <span className="text-slate-600">•</span>
            <Link to="/verify" className="text-indigo-400 hover:text-indigo-300 transition-colors font-medium">
              Public Verification
            </Link>
          </div>

          {/* Security & Architecture Indicators */}
          <div className="flex items-center flex-wrap gap-4 sm:gap-6">
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Argon2id + AES-256</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Constant-Time Verification</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>FastAPI + PostgreSQL + React 18</span>
            </div>
          </div>

          {/* Copyright */}
          <div className="text-slate-400">
            © 2026 CertificateFlow. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};
