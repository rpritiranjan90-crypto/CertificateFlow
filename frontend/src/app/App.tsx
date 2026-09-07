import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme';
import { AuthProvider } from './AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { HomePage } from '@/features/home/HomePage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

import { ProjectTemplatesPage } from '@/features/templates/ProjectTemplatesPage';
import { ProjectDatasetsPage } from '@/features/datasets/ProjectDatasetsPage';
import { CertificateGenerationPage } from '@/features/certificates/CertificateGenerationPage';
import { ProjectEmailCampaignsPage } from '@/features/emailCampaigns/ProjectEmailCampaignsPage';
import { ProjectAnalyticsPage } from '@/features/analytics/ProjectAnalyticsPage';
import { TemplateDesignerPage } from '@/features/designer/TemplateDesignerPage';
import { PublicVerificationPage } from '@/features/verification/PublicVerificationPage';
import { ErrorBoundary } from '@/components/system/ErrorBoundary';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <BrowserRouter>
          <Routes>
            {/* Public Standalone Verification Routes */}
            <Route path="/verify" element={<PublicVerificationPage />} />
            <Route path="/verify/:verificationCode" element={<PublicVerificationPage />} />

            {/* Standard App Layout */}
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              
              {/* Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:projectId/templates"
                element={
                  <ProtectedRoute>
                    <ProjectTemplatesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:projectId/datasets"
                element={
                  <ProtectedRoute>
                    <ProjectDatasetsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:projectId/certificates"
                element={
                  <ProtectedRoute>
                    <CertificateGenerationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:projectId/email-campaigns"
                element={
                  <ProtectedRoute>
                    <ProjectEmailCampaignsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:projectId/analytics"
                element={
                  <ProtectedRoute>
                    <ProjectAnalyticsPage />
                  </ProtectedRoute>
                }
              />
            </Route>


            {/* Dedicated Full-Screen Canvas Designer */}
            <Route
              path="/projects/:projectId/templates/:templateId"
              element={
                <ProtectedRoute>
                  <TemplateDesignerPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
