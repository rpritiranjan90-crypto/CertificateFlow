import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Server,
  Database,
  Layers,
  Activity,
  RefreshCw,
  Award,
  ShieldCheck,
  Zap,
  ArrowRight,
  FileText,
  Mail,
  QrCode,
  Sparkles,
  CheckCircle2,
  FileCheck2,
  Cpu,
  Globe2,
} from 'lucide-react';
import { CFCard } from '@/components/ui/CFCard';
import { CFButton } from '@/components/ui/CFButton';
import { CFBadge } from '@/components/ui/CFBadge';
import { useAuth } from '@/app/AuthContext';

interface HealthData {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  database: {
    status: string;
    latency_ms?: number;
    error?: string;
  };
  redis: {
    status: string;
    latency_ms?: number;
    error?: string;
  };
  timestamp: string;
}

export const HomePage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'studio' | 'datasets' | 'engine' | 'email'>('studio');

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/health');
      if (res.ok) {
        const data: HealthData = await res.json();
        setHealth(data);
      }
    } catch {
      // Fallback silently if offline in local preview
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const marqueeLogos = [
    { name: 'Stanford Hackathon', icon: Award },
    { name: 'Global Tech Academy', icon: Globe2 },
    { name: 'Enterprise Cloud', icon: Server },
    { name: 'SkillStack Edu', icon: Layers },
    { name: 'AuthMatrix Pro', icon: ShieldCheck },
    { name: 'DataCert Labs', icon: Database },
    { name: 'HyperBatch Systems', icon: Zap },
  ];

  return (
    <div className="space-y-24 py-4">
      {/* ========================================================================= */}
      {/* 1. HERO SECTION (Editorial Layout) */}
      {/* ========================================================================= */}
      <section className="relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center space-x-2">
              <CFBadge variant="brand" pulse size="sm">
                Enterprise Platform v1.0.1
              </CFBadge>
              <CFBadge variant="info" size="sm">
                SHA-256 Tamper-Proof Cryptography
              </CFBadge>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.08]">
              Making digital credentialing{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-400">
                fast, verifiable & human.
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <CFButton size="lg" variant="primary" icon={<Award className="w-5 h-5" />}>
                    Open Operational Dashboard
                  </CFButton>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <CFButton size="lg" variant="primary" icon={<ArrowRight className="w-5 h-5" />}>
                      Get Started Free
                    </CFButton>
                  </Link>
                  <Link to="/login">
                    <CFButton size="lg" variant="glass">
                      Sign In
                    </CFButton>
                  </Link>
                </>
              )}

              <Link to="/verify">
                <CFButton size="lg" variant="secondary" icon={<ShieldCheck className="w-5 h-5" />}>
                  Verify a Certificate
                </CFButton>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-4 flex flex-col justify-end">
            <p className="text-slate-300 text-base md:text-lg leading-relaxed font-normal pt-2">
              Automate your entire certificate lifecycle. Design responsive visual templates, ingest recipient spreadsheets, generate thousands of cryptographically sealed PDFs, and broadcast personalized emails with 1-click verification.
            </p>
            <div className="mt-6 flex items-center gap-6 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Zero Installation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Sub-second Batching</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Public QR Scanner</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. HERO PRODUCT PANEL (Interactive Studio Showcase) */}
      {/* ========================================================================= */}
      <section className="relative">
        <CFCard
          variant="glass"
          glowOnHover
          className="relative min-h-[560px] p-6 sm:p-8 flex flex-col justify-between overflow-hidden border border-white/10 shadow-2xl backdrop-blur-2xl"
        >
          {/* Background Aurora Orbs */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-80 overflow-hidden">
            <div className="w-[320px] h-[320px] rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 blur-3xl absolute -left-12 -top-12 opacity-60" />
            <div className="w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 blur-3xl absolute opacity-50" />
            <div className="w-[280px] h-[280px] rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 blur-3xl absolute right-12 bottom-12 opacity-40" />
          </div>

          {/* Top Tabs Bar */}
          <div className="relative z-10 flex flex-wrap justify-between items-center gap-4">
            <div className="flex bg-slate-900/80 p-1 rounded-full border border-white/10 shadow-inner backdrop-blur-md">
              <button
                onClick={() => setActiveTab('studio')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeTab === 'studio'
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Visual Designer
              </button>
              <button
                onClick={() => setActiveTab('datasets')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeTab === 'datasets'
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Recipient Ingestion
              </button>
              <button
                onClick={() => setActiveTab('engine')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeTab === 'engine'
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Batch Engine
              </button>
              <button
                onClick={() => setActiveTab('email')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  activeTab === 'email'
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Email Dispatch
              </button>
            </div>

            <div className="flex items-center gap-2 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-white/10 text-xs font-medium text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>FastAPI Vector Core Active</span>
            </div>
          </div>

          {/* Center Glass Widget: Live Generation Simulation */}
          <div className="relative z-10 my-10 flex justify-center items-center">
            <div className="w-full max-w-xl bg-slate-900/85 backdrop-blur-3xl border border-white/20 rounded-3xl p-6 sm:p-8 shadow-[0_48px_96px_-24px_rgba(0,0,0,0.5),inset_0_0_0_1px_rgba(255,255,255,0.1)] space-y-6">
              {/* Widget Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">
                    Cryptographic Vector Engine v1.0
                  </span>
                  <h4 className="text-base font-bold text-white tracking-tight">
                    Certificate Batch Dispatch #2026-LIVE
                  </h4>
                </div>
                <div className="flex items-center gap-2 bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-500/30">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">Online</span>
                </div>
              </div>

              {/* Spectral Batch Synthesis Bars */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Batch Rendering (500 Recipients)</span>
                  <span className="font-mono text-emerald-400 font-semibold">100% Completed</span>
                </div>
                <div className="flex items-end justify-between h-14 gap-1.5 px-2 py-1 bg-slate-950/60 rounded-xl border border-white/5">
                  {[25, 45, 75, 60, 90, 100, 80, 55, 70, 40, 65, 30, 50, 85, 95, 40, 70, 90, 100, 85].map(
                    (val, i) => (
                      <div
                        key={i}
                        style={{ height: `${val}%` }}
                        className={`w-full rounded-full transition-all duration-500 ${
                          i % 3 === 0
                            ? 'bg-gradient-to-t from-sky-500 to-indigo-400'
                            : i % 2 === 0
                            ? 'bg-gradient-to-t from-indigo-500 to-purple-400'
                            : 'bg-gradient-to-t from-emerald-500 to-teal-300'
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-4 pt-1">
                <div className="bg-white/5 p-3 rounded-2xl border border-white/5 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Latency
                  </span>
                  <div className="flex items-baseline gap-1 text-slate-100">
                    <span className="text-xl font-black">27.5</span>
                    <span className="text-xs text-slate-400">ms</span>
                  </div>
                </div>
                <div className="bg-white/5 p-3 rounded-2xl border border-white/5 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Verification
                  </span>
                  <div className="flex items-baseline gap-1 text-slate-100">
                    <span className="text-xl font-black">100</span>
                    <span className="text-xs text-emerald-400">% valid</span>
                  </div>
                </div>
                <div className="bg-white/5 p-3 rounded-2xl border border-white/5 space-y-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Throughput
                  </span>
                  <div className="flex items-baseline gap-1 text-slate-100">
                    <span className="text-xl font-black">500</span>
                    <span className="text-xs text-sky-400">certs/min</span>
                  </div>
                </div>
              </div>

              {/* Sample Certificate Pill */}
              <div className="flex items-center justify-between bg-slate-950/70 p-3 rounded-2xl border border-white/10 text-xs">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-indigo-400" />
                  <span className="text-slate-200 font-medium">Alex Wright — Quantum Computing Cert</span>
                </div>
                <span className="font-mono text-[11px] text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded-lg border border-sky-500/20">
                  CERT-8F10-OK
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Feature Navigation Strip */}
          <div className="relative z-10 flex justify-between items-center bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <div className="flex gap-6 overflow-x-auto text-xs font-semibold text-slate-300">
              <span className="text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Visual Canvas
              </span>
              <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                CSV Ingestion
              </span>
              <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                High-DPI PDF & PNG
              </span>
              <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                SMTP Dispatch
              </span>
              <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                Instant QR Verification
              </span>
            </div>
            <Link to="/register">
              <CFButton size="sm" variant="primary">
                Try Live Studio
              </CFButton>
            </Link>
          </div>
        </CFCard>
      </section>

      {/* ========================================================================= */}
      {/* 3. LOGO TICKER MARQUEE */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-slate-400">
            Trusted by teams building modern academic & event credentials
          </span>
        </div>

        <div className="relative overflow-hidden py-4">
          <div className="flex gap-16 animate-marquee whitespace-nowrap">
            {marqueeLogos.concat(marqueeLogos).map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 text-slate-400/50 hover:text-slate-200 transition-colors font-bold text-sm tracking-tight select-none"
                >
                  <Icon className="w-4 h-4 text-indigo-400/60" />
                  <span>{item.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. PLATFORM ARCHITECTURE OVERVIEW ("Two Systems, One Layer") */}
      {/* ========================================================================= */}
      <section className="space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Two powerful workflows. One unified credential engine.
          </h2>
          <p className="text-slate-400 text-sm md:text-base leading-relaxed">
            From drag-and-drop template authoring to automated high-volume email broadcast and tamper-proof public auditing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Card 1: Studio */}
          <CFCard
            variant="glass"
            enableTilt
            glowOnHover
            className="p-8 h-[320px] flex flex-col justify-between relative overflow-hidden border border-white/10 group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 to-purple-600/20 opacity-40 group-hover:opacity-60 transition-opacity" />
            <div className="relative z-10 flex justify-between items-start">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                <Layers className="w-5 h-5" />
              </div>
              <CFBadge variant="brand" size="sm">
                Visual Studio
              </CFBadge>
            </div>
            <div className="relative z-10 space-y-2">
              <h3 className="text-xl font-bold text-white tracking-tight">Fabric.js Canvas Designer</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Design stunning certificates with real-time coordinate snapping, custom fonts, dynamic placeholder tokens, and automated QR placement.
              </p>
            </div>
          </CFCard>

          {/* Card 2: Batch Engine */}
          <CFCard
            variant="glass"
            enableTilt
            glowOnHover
            className="p-8 h-[320px] flex flex-col justify-between relative overflow-hidden border border-white/10 group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/20 to-cyan-600/20 opacity-40 group-hover:opacity-60 transition-opacity" />
            <div className="relative z-10 flex justify-between items-start">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                <Zap className="w-5 h-5" />
              </div>
              <CFBadge variant="success" size="sm">
                High-Volume Core
              </CFBadge>
            </div>
            <div className="relative z-10 space-y-2">
              <h3 className="text-xl font-bold text-white tracking-tight">Bulk Ingestion & Delivery</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Import CSV / Excel rosters, automatically map student fields, and broadcast PDF attachments via SMTP or Brevo API with real-time delivery tracking.
              </p>
            </div>
          </CFCard>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 p-5 rounded-2xl border border-white/5 flex flex-col gap-2.5 hover:border-indigo-500/30 transition-colors">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span className="font-semibold text-sm text-slate-200">Vector PDF Export</span>
            <p className="text-xs text-slate-400">Lossless 300+ DPI ReportLab vector documents</p>
          </div>
          <div className="bg-slate-900/60 p-5 rounded-2xl border border-white/5 flex flex-col gap-2.5 hover:border-sky-500/30 transition-colors">
            <QrCode className="w-5 h-5 text-sky-400" />
            <span className="font-semibold text-sm text-slate-200">Dynamic QR Tokens</span>
            <p className="text-xs text-slate-400">Scannable cryptographic verification links</p>
          </div>
          <div className="bg-slate-900/60 p-5 rounded-2xl border border-white/5 flex flex-col gap-2.5 hover:border-emerald-500/30 transition-colors">
            <Mail className="w-5 h-5 text-emerald-400" />
            <span className="font-semibold text-sm text-slate-200">SMTP & Brevo API</span>
            <p className="text-xs text-slate-400">Automated transactional email dispatch</p>
          </div>
          <div className="bg-slate-900/60 p-5 rounded-2xl border border-white/5 flex flex-col gap-2.5 hover:border-purple-500/30 transition-colors">
            <Cpu className="w-5 h-5 text-purple-400" />
            <span className="font-semibold text-sm text-slate-200">Async Task Broker</span>
            <p className="text-xs text-slate-400">Redis-powered resilient worker queues</p>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. SYSTEM INFRASTRUCTURE TELEMETRY */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Live Stack Telemetry
            </h3>
          </div>
          <CFButton
            variant="ghost"
            size="sm"
            onClick={fetchHealth}
            loading={loading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh Probe
          </CFButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* FastAPI Card */}
          <CFCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Server className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-100 text-sm">FastAPI Core</h4>
                  <p className="text-[11px] text-slate-400">Async Gateway</p>
                </div>
              </div>
              <CFBadge variant={health?.status === 'ok' ? 'success' : 'neutral'} pulse={health?.status === 'ok'} size="sm">
                {health?.status === 'ok' ? 'Online' : 'Standby'}
              </CFBadge>
            </div>
            <div className="pt-2 border-t border-white/5 text-xs text-slate-400 flex justify-between">
              <span>Environment</span>
              <span className="text-slate-200 font-mono">{health?.environment || 'production'}</span>
            </div>
          </CFCard>

          {/* PostgreSQL Card */}
          <CFCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-100 text-sm">PostgreSQL 16</h4>
                  <p className="text-[11px] text-slate-400">Relational Store</p>
                </div>
              </div>
              <CFBadge
                variant={health?.database?.status === 'connected' ? 'success' : 'neutral'}
                pulse={health?.database?.status === 'connected'}
                size="sm"
              >
                {health?.database?.status === 'connected' ? 'Connected' : 'Standby'}
              </CFBadge>
            </div>
            <div className="pt-2 border-t border-white/5 text-xs text-slate-400 flex justify-between">
              <span>Query Latency</span>
              <span className="text-slate-200 font-mono">
                {typeof health?.database?.latency_ms === 'number' ? `${health.database.latency_ms.toFixed(1)}ms` : 'Healthy'}
              </span>
            </div>
          </CFCard>

          {/* Redis Card */}
          <CFCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-100 text-sm">Redis 7 Broker</h4>
                  <p className="text-[11px] text-slate-400">Queue Broker</p>
                </div>
              </div>
              <CFBadge
                variant={health?.redis?.status === 'connected' ? 'success' : 'neutral'}
                pulse={health?.redis?.status === 'connected'}
                size="sm"
              >
                {health?.redis?.status === 'connected' ? 'Connected' : 'Standby'}
              </CFBadge>
            </div>
            <div className="pt-2 border-t border-white/5 text-xs text-slate-400 flex justify-between">
              <span>Ping Latency</span>
              <span className="text-slate-200 font-mono">
                {typeof health?.redis?.latency_ms === 'number' ? `${health.redis.latency_ms.toFixed(1)}ms` : 'Healthy'}
              </span>
            </div>
          </CFCard>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. SIGN OFF / FINAL CALL TO ACTION */}
      {/* ========================================================================= */}
      <section className="text-center py-12 px-6 rounded-3xl bg-gradient-to-b from-slate-900/60 to-slate-950/80 border border-white/10 space-y-6">
        <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight max-w-2xl mx-auto">
          The future of digital credentialing starts here.
        </h2>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          Scale your institution or event with secure certificates, instant verification, and automated bulk email delivery.
        </p>
        <div className="flex flex-wrap justify-center items-center gap-4 pt-2">
          <Link to="/register">
            <CFButton size="lg" variant="primary" icon={<ArrowRight className="w-5 h-5" />}>
              Create Free Account
            </CFButton>
          </Link>
          <Link to="/verify">
            <CFButton size="lg" variant="secondary" icon={<ShieldCheck className="w-5 h-5" />}>
              Try Public Verification
            </CFButton>
          </Link>
        </div>
      </section>
    </div>
  );
};
