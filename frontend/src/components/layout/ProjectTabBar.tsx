import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Layers,
  Storage,
  WorkspacePremium,
  Email,
  BarChart,
} from '@mui/icons-material';

export interface ProjectTabBarProps {
  projectId: string;
  currentTab?: string;
  projectName?: string;
}

export const ProjectTabBar: React.FC<ProjectTabBarProps> = ({ projectId }) => {
  const location = useLocation();

  const tabs = [
    {
      label: 'Templates',
      path: `/projects/${projectId}/templates`,
      icon: <Layers sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Datasets & Recipients',
      path: `/projects/${projectId}/datasets`,
      icon: <Storage sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Generate & Certificates',
      path: `/projects/${projectId}/certificates`,
      icon: <WorkspacePremium sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Email Campaigns',
      path: `/projects/${projectId}/email-campaigns`,
      icon: <Email sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Analytics & Reports',
      path: `/projects/${projectId}/analytics`,
      icon: <BarChart sx={{ fontSize: 18 }} />,
    },
  ];

  return (
    <div className="w-full border-b border-surface-border bg-surface-card/40 rounded-cf-md p-1.5 flex items-center overflow-x-auto gap-1 mb-6 shadow-sm">
      {tabs.map((tab) => {
        const isActive = location.pathname.startsWith(tab.path);
        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-cf-sm text-xs font-semibold whitespace-nowrap transition-all duration-180 ${
              isActive
                ? 'bg-gradient-to-r from-brand-primary to-brand-hover text-white shadow-md shadow-brand-primary/20'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
            }`}
          >
            <span className={isActive ? 'text-white' : 'text-slate-400'}>{tab.icon}</span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
};
