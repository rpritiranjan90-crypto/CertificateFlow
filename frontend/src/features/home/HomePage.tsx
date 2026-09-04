import React, { useEffect, useState } from 'react';
import { 
  Server, 
  Database, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Activity,
  RefreshCw
} from 'lucide-react';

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
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/health');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      const data: HealthData = await res.json();
      setHealth(data);
    } catch (err: any) {
      setError(err.message || 'Unable to connect to backend server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Banner / Phase 1 Status */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-surface-card to-surface-card/60 border border-surface-border p-8 md:p-10 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-brand-primary/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-3xl space-y-4 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/30 text-indigo-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"></span>
            <span>Phase 1 Milestone Complete</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Certificate Generator & Bulk Mailer
          </h1>
          <p className="text-slate-300 text-base md:text-lg leading-relaxed">
            Welcome to the foundational environment for <strong className="text-white">CertificateFlow</strong>. 
            The full-stack application shell, FastAPI backend, PostgreSQL connectivity, and design systems are active and verified.
          </p>
        </div>
      </div>

      {/* Error Alert if backend is disconnected */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center space-x-3 text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <div>
            <span className="font-semibold">Connection Notice: </span>
            <span>{error}. Ensure the FastAPI backend is running on port 8000.</span>
          </div>
        </div>
      )}

      {/* Real-Time Health & Infrastructure Monitor Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Backend API Card */}
        <div className="p-6 rounded-xl bg-surface-card border border-surface-border shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">FastAPI Backend</h3>
                <p className="text-xs text-slate-400">REST API Gateway</p>
              </div>
            </div>
            {loading ? (
              <RefreshCw className="w-4 h-4 text-slate-400 animate-spin" />
            ) : health?.status === 'ok' ? (
              <span className="flex items-center space-x-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Online</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-xs font-medium text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Offline</span>
              </span>
            )}
          </div>
          <div className="pt-2 border-t border-surface-border/60 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Environment:</span>
              <span className="text-slate-200 font-mono">{health?.environment || 'development'}</span>
            </div>
            <div className="flex justify-between">
              <span>Version:</span>
              <span className="text-slate-200 font-mono">{health?.version || '1.0.0'}</span>
            </div>
          </div>
        </div>

        {/* PostgreSQL Database Card */}
        <div className="p-6 rounded-xl bg-surface-card border border-surface-border shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">PostgreSQL 16</h3>
                <p className="text-xs text-slate-400">Relational Database</p>
              </div>
            </div>
            {health?.database.status === 'connected' ? (
              <span className="flex items-center space-x-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Connected</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-xs font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                <Activity className="w-3.5 h-3.5" />
                <span>Docker Ready</span>
              </span>
            )}
          </div>
          <div className="pt-2 border-t border-surface-border/60 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className="text-slate-200">{health?.database.status || 'Checking...'}</span>
            </div>
            <div className="flex justify-between">
              <span>Latency:</span>
              <span className="text-slate-200 font-mono">
                {health?.database.latency_ms ? `${health.database.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Redis Task Queue Card */}
        <div className="p-6 rounded-xl bg-surface-card border border-surface-border shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Redis 7 Broker</h3>
                <p className="text-xs text-slate-400">Task Queue & Cache</p>
              </div>
            </div>
            {health?.redis.status === 'connected' ? (
              <span className="flex items-center space-x-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Connected</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-xs font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                <Activity className="w-3.5 h-3.5" />
                <span>Docker Ready</span>
              </span>
            )}
          </div>
          <div className="pt-2 border-t border-surface-border/60 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Queue Status:</span>
              <span className="text-slate-200">{health?.redis.status || 'Checking...'}</span>
            </div>
            <div className="flex justify-between">
              <span>Latency:</span>
              <span className="text-slate-200 font-mono">
                {health?.redis.latency_ms ? `${health.redis.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Phase Roadmap Progression View */}
      <div className="p-6 rounded-xl bg-surface-card border border-surface-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Project Build Roadmap</h2>
            <p className="text-xs text-slate-400">Strict phase-by-phase execution status</p>
          </div>
          <button 
            onClick={fetchHealth} 
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-slate-600 text-slate-200 text-xs font-medium transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Health</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 flex items-start space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-semibold text-emerald-400">Phase 0 — Planning</span>
              <p className="text-xs text-slate-400">Docs, PRD, TRD, DB schema, UI/UX specs</p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 flex items-start space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-semibold text-emerald-400">Phase 1 — Foundation</span>
              <p className="text-xs text-slate-400">Vite/React shell, FastAPI API, Docker, Health check</p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-surface-elevated/40 border border-surface-border flex items-start space-x-3 opacity-80">
            <span className="w-5 h-5 rounded-full border-2 border-indigo-400/80 flex items-center justify-center text-[10px] font-bold text-indigo-300 mt-0.5 flex-shrink-0">
              2
            </span>
            <div>
              <span className="text-xs font-semibold text-indigo-300">Phase 2 — Auth & Projects</span>
              <p className="text-xs text-slate-400">Register/login, project CRUD & dashboard</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
