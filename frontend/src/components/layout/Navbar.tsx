import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/AuthContext';
import {
  Award,
  Layers,
  LogOut,
  LogIn,
  UserPlus,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { CFButton } from '@/components/ui/CFButton';
import { CFBadge } from '@/components/ui/CFBadge';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { label: 'Overview', path: '/', icon: Layers },
    ...(isAuthenticated ? [{ label: 'Dashboard', path: '/dashboard', icon: Award }] : []),
    { label: 'Verify Certificate', path: '/verify', icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-surface-border cf-glass shadow-glass-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <Link to="/" className="flex items-center space-x-3 group select-none">
            <div className="flex items-center justify-center w-10 h-10 rounded-cf-md bg-gradient-to-br from-brand-primary via-indigo-600 to-brand-secondary shadow-md shadow-brand-primary/20 group-hover:scale-105 group-hover:shadow-aurora-glow transition-all duration-200">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-lg tracking-tight text-white font-sans">
                  Certificate<span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-light to-brand-secondary">Flow</span>
                </span>
                <CFBadge variant="brand" size="sm" pulse>
                  SaaS v1.0
                </CFBadge>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">Certificate Generator & Bulk Mailer</p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive =
                link.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-cf-md text-xs font-semibold transition-all duration-180 ${
                    isActive
                      ? 'text-white bg-surface-elevated/90 border border-white/10 shadow-glass-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Profile / Auth Actions */}
          <div className="hidden md:flex items-center space-x-3">
            {isAuthenticated && user ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2.5 px-3 py-1.5 rounded-cf-md bg-surface-card border border-surface-border text-xs">
                  <div className="w-6 h-6 rounded-md bg-brand-primary/20 border border-brand-primary/30 text-indigo-300 flex items-center justify-center font-bold text-xs">
                    {(user?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="text-slate-200 font-medium">
                    {user?.full_name || user?.email || 'User'}
                  </span>
                </div>

                <CFButton
                  variant="danger"
                  size="sm"
                  onClick={handleLogout}
                  icon={<LogOut className="w-3.5 h-3.5" />}
                >
                  Sign Out
                </CFButton>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login">
                  <CFButton variant="glass" size="sm" icon={<LogIn className="w-3.5 h-3.5" />}>
                    Sign In
                  </CFButton>
                </Link>
                <Link to="/register">
                  <CFButton variant="primary" size="sm" icon={<UserPlus className="w-3.5 h-3.5" />}>
                    Get Started
                  </CFButton>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-cf-md text-slate-300 hover:text-white hover:bg-surface-elevated/80 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-surface-border bg-surface-card/95 backdrop-blur-xl px-4 pt-3 pb-5 space-y-3">
          <div className="space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive =
                link.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-cf-md text-sm font-medium ${
                    isActive
                      ? 'text-white bg-surface-elevated border border-white/10'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-surface-border/80">
            {isAuthenticated && user ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-xs text-slate-300">
                  <span className="font-semibold text-white">
                    {user?.full_name || user?.email || 'User'}
                  </span>
                  {user?.email && <span className="text-slate-500">({user.email})</span>}
                </div>
                <CFButton
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full"
                  icon={<LogOut className="w-3.5 h-3.5" />}
                >
                  Sign Out
                </CFButton>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <CFButton variant="glass" size="sm" className="w-full">
                    Sign In
                  </CFButton>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <CFButton variant="primary" size="sm" className="w-full">
                    Register
                  </CFButton>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
