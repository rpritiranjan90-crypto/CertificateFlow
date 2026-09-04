import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/AuthContext';
import { Award, Layers, LogOut, LogIn, UserPlus } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-surface-border bg-surface-app/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-lg shadow-brand-primary/20 group-hover:scale-105 transition-transform">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight text-white">
                  Certificate<span className="text-brand-secondary">Flow</span>
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/20 text-indigo-300 border border-brand-primary/30">
                  v1.0 (Phase 2)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">Certificate Generator & Bulk Mailer</p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-2">
            <Link
              to="/"
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                location.pathname === '/'
                  ? 'text-white bg-surface-card border border-surface-border'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Overview</span>
            </Link>

            {isAuthenticated && (
              <Link
                to="/dashboard"
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  location.pathname === '/dashboard'
                    ? 'text-white bg-surface-card border border-surface-border'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Dashboard</span>
              </Link>
            )}
          </nav>

          {/* User Profile / Auth Actions */}
          <div className="flex items-center space-x-3">
            {isAuthenticated && user ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-surface-card border border-surface-border text-xs">
                  <div className="w-6 h-6 rounded-lg bg-brand-primary/20 text-indigo-300 flex items-center justify-center font-bold text-xs">
                    {user.full_name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-slate-200 font-medium hidden sm:inline">{user.full_name}</span>
                </div>

                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated/80 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-xs font-medium transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-surface-card hover:bg-surface-elevated text-slate-200 text-xs font-semibold border border-surface-border transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-400" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="flex items-center space-x-1 px-3.5 py-1.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-md shadow-brand-primary/25 transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
