import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  CircularProgress,
  Typography,
  Alert,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';

import {
  Template,
  TemplateField,
  SupportedFieldKey,
  TypographyConfig,
} from '../../types/template';
import { Project } from '../../types/project';
import { getProject } from '../../services/projectService';
import {
  getTemplate,
  updateTemplate,
  uploadBackgroundImage,
  fetchBackgroundBlobUrl,
} from '../../services/templateService';

import { DesignerToolbar } from './DesignerToolbar';
import { DesignerFieldPalette } from './DesignerFieldPalette';
import { DesignerCanvas } from './DesignerCanvas';
import { DesignerInspector } from './DesignerInspector';
import { LivePreviewModal } from './LivePreviewModal';

const DEFAULT_TYPOGRAPHY_BY_KEY: Record<SupportedFieldKey, Partial<TypographyConfig>> = {
  recipient_name: {
    font_family: 'Playfair Display',
    font_size: 42,
    font_weight: 'bold',
    font_style: 'normal',
    color: '#1E293B',
    alignment: 'center',
  },
  course_name: {
    font_family: 'Inter',
    font_size: 26,
    font_weight: 'bold',
    font_style: 'normal',
    color: '#334155',
    alignment: 'center',
  },
  date: {
    font_family: 'Inter',
    font_size: 18,
    font_weight: 'normal',
    font_style: 'normal',
    color: '#64748B',
    alignment: 'center',
  },
  certificate_id: {
    font_family: 'Roboto',
    font_size: 14,
    font_weight: 'normal',
    font_style: 'normal',
    color: '#94A3B8',
    alignment: 'center',
  },
  organization_name: {
    font_family: 'Cinzel',
    font_size: 28,
    font_weight: 'bold',
    font_style: 'normal',
    color: '#0F172A',
    alignment: 'center',
  },
  custom_text: {
    font_family: 'Merriweather',
    font_size: 18,
    font_weight: 'normal',
    font_style: 'italic',
    color: '#475569',
    alignment: 'center',
  },
};

export const TemplateDesignerPage: React.FC = () => {
  const { projectId, templateId } = useParams<{
    projectId: string;
    templateId: string;
  }>();
  const navigate = useNavigate();

  // Core Data State
  const [project, setProject] = useState<Project | null>(null);
  const [template, setTemplate] = useState<Template | null>(null);
  const [bgBlobUrl, setBgBlobUrl] = useState<string | null>(null);
  const [fields, setFields] = useState<TemplateField[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);

  // UI & Loading States
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [zoom, setZoom] = useState(0.75);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isUnsavedExitOpen, setIsUnsavedExitOpen] = useState(false);

  // Feedback Messages
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // 1. Initial Data Fetch
  const loadData = useCallback(async () => {
    if (!projectId || !templateId) return;
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const [projData, tmplData] = await Promise.all([
        getProject(projectId),
        getTemplate(projectId, templateId),
      ]);
      setProject(projData);
      setTemplate(tmplData);
      setFields(
        tmplData.fields.map((f: TemplateField, idx: number) => ({
          ...f,
          id: f.id || `field_${Date.now()}_${idx}`,
        }))
      );

      // Load background image blob if exists
      if (tmplData.background_image_path) {
        try {
          const blobUrl = await fetchBackgroundBlobUrl(projectId, templateId);
          setBgBlobUrl(blobUrl);
        } catch {
          // If fetch fails, keep blobUrl as null
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load template details.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId, templateId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Active selected field memo
  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedFieldId) || null,
    [fields, selectedFieldId]
  );

  // 2. Background Upload Handler
  const handleUploadBackground = async (file: File) => {
    if (!projectId || !templateId) return;
    try {
      setIsUploadingBg(true);
      setErrorMessage(null);
      const res = await uploadBackgroundImage(projectId, templateId, file);

      // Refresh blob URL
      const newBlobUrl = await fetchBackgroundBlobUrl(projectId, templateId);
      setBgBlobUrl(newBlobUrl);

      setTemplate((prev) =>
        prev
          ? {
              ...prev,
              background_width: res.background_width,
              background_height: res.background_height,
              background_image_path: 'updated',
            }
          : null
      );

      setIsDirty(true);
      setSuccessToast('Background image uploaded successfully!');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload background image.');
    } finally {
      setIsUploadingBg(false);
    }
  };

  // 3. Add Dynamic Field Handler
  const handleAddField = (key: SupportedFieldKey) => {
    const canvasW = template?.background_width || 1200;
    const canvasH = template?.background_height || 800;

    const defaultTypo = DEFAULT_TYPOGRAPHY_BY_KEY[key] || {
      font_family: 'Inter',
      font_size: 24,
      font_weight: 'normal',
      font_style: 'normal',
      color: '#000000',
      alignment: 'center',
    };

    const newFieldId = `field_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newField: TemplateField = {
      id: newFieldId,
      field_key: key,
      field_type: 'text',
      label: key
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      x: canvasW / 2,
      y: canvasH / 2 + (fields.length * 30 - 60),
      typography: defaultTypo,
      default_text: `{{${key}}}`,
      z_index: fields.length + 1,
    };

    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(newFieldId);
    setIsDirty(true);
  };

  // 4. Update Field Details
  const handleUpdateField = (updated: Partial<TemplateField>) => {
    if (!selectedFieldId) return;
    setFields((prev) =>
      prev.map((f) => (f.id === selectedFieldId ? { ...f, ...updated } : f))
    );
    setIsDirty(true);
  };

  // 5. Update Field Typography
  const handleUpdateTypography = (updatedTypo: Partial<TypographyConfig>) => {
    if (!selectedFieldId) return;
    setFields((prev) =>
      prev.map((f) =>
        f.id === selectedFieldId
          ? { ...f, typography: { ...f.typography, ...updatedTypo } }
          : f
      )
    );
    setIsDirty(true);
  };

  // 6. Update Field Position
  const handleUpdateFieldPosition = (id: string, x: number, y: number) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, x, y } : f))
    );
    setIsDirty(true);
  };

  // 7. Delete Field
  const handleDeleteField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    if (selectedFieldId === id) {
      setSelectedFieldId(null);
    }
    setIsDirty(true);
  };

  // 8. Save Template
  const handleSave = async () => {
    if (!projectId || !templateId || !template) return;
    try {
      setIsSaving(true);
      setErrorMessage(null);

      const payload = {
        name: template.name,
        canvas_config: { zoom, version: '5.3.0' },
        status: fields.length > 0 && template.background_width ? 'configured' : 'draft',
        fields: fields.map((f, idx) => ({
          field_key: f.field_key,
          field_type: f.field_type || 'text',
          label: f.label || f.field_key,
          x: f.x,
          y: f.y,
          width: f.width,
          height: f.height,
          typography: f.typography,
          default_text: f.default_text || `{{${f.field_key}}}`,
          z_index: idx + 1,
        })),
      };

      const updated = await updateTemplate(projectId, templateId, payload);
      setTemplate(updated);
      setFields(
        updated.fields.map((f, idx) => ({
          ...f,
          id: f.id || `field_${Date.now()}_${idx}`,
        }))
      );
      setIsDirty(false);
      setSuccessToast('Template saved successfully!');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save template.');
    } finally {
      setIsSaving(false);
    }
  };

  // 9. Back Navigation with Guard
  const handleBack = () => {
    if (isDirty) {
      setIsUnsavedExitOpen(true);
    } else {
      navigate(`/projects/${projectId}/templates`);
    }
  };

  // 10. Zoom Controls
  const handleZoomIn = () => setZoom((z) => Math.min(2.0, z + 0.1));
  const handleZoomOut = () => setZoom((z) => Math.max(0.25, z - 0.1));
  const handleZoomReset = () => setZoom(0.75);

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        bgcolor="#0B0F19"
        flexDirection="column"
        gap={2}
      >
        <CircularProgress size={48} sx={{ color: '#6366F1' }} />
        <Typography color="#94A3B8">Loading visual template designer...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#0B0F19', overflow: 'hidden' }}>
      {/* Top Bar */}
      <DesignerToolbar
        templateName={template?.name || 'Certificate Template'}
        projectName={project?.name || 'Project'}
        isDirty={isDirty}
        isSaving={isSaving}
        zoom={zoom}
        onBack={handleBack}
        onSave={handleSave}
        onPreview={() => setIsPreviewOpen(true)}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
      />

      {/* Main Designer 3-Panel Layout */}
      <Box sx={{ flexGrow: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left Panel: Field Palette & Background Upload */}
        <DesignerFieldPalette
          hasBackground={Boolean(template?.background_image_path)}
          bgWidth={template?.background_width || null}
          bgHeight={template?.background_height || null}
          isUploadingBg={isUploadingBg}
          fields={fields}
          selectedFieldId={selectedFieldId}
          onUploadBackground={handleUploadBackground}
          onAddField={handleAddField}
          onSelectField={setSelectedFieldId}
          onDeleteField={handleDeleteField}
        />

        {/* Center Panel: Fabric.js Canvas */}
        <DesignerCanvas
          bgUrl={bgBlobUrl}
          bgWidth={template?.background_width || 1200}
          bgHeight={template?.background_height || 800}
          fields={fields}
          selectedFieldId={selectedFieldId}
          zoom={zoom}
          onSelectField={setSelectedFieldId}
          onUpdateFieldPosition={handleUpdateFieldPosition}
          onDeleteSelectedField={() => selectedFieldId && handleDeleteField(selectedFieldId)}
        />

        {/* Right Panel: Properties Inspector */}
        <DesignerInspector
          selectedField={selectedField}
          onUpdateField={handleUpdateField}
          onUpdateTypography={handleUpdateTypography}
          onDeleteField={handleDeleteField}
        />
      </Box>

      {/* Live Sample Preview Modal */}
      <LivePreviewModal
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        backgroundUrl={bgBlobUrl}
        bgWidth={template?.background_width || 1200}
        bgHeight={template?.background_height || 800}
        fields={fields}
        templateName={template?.name || 'certificate'}
      />

      {/* Unsaved Changes Confirmation Dialog */}
      <Dialog
        open={isUnsavedExitOpen}
        onClose={() => setIsUnsavedExitOpen(false)}
        PaperProps={{
          sx: { bgcolor: '#1E293B', borderRadius: 3, border: '1px solid #334155', color: 'white' },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Unsaved Changes</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: '#94A3B8' }}>
            You have unsaved changes on this certificate template. If you leave without saving, your modifications will be lost.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setIsUnsavedExitOpen(false)} sx={{ color: '#94A3B8' }}>
            Stay & Keep Editing
          </Button>
          <Button
            onClick={() => {
              setIsUnsavedExitOpen(false);
              navigate(`/projects/${projectId}/templates`);
            }}
            variant="contained"
            sx={{ bgcolor: '#EF4444', fontWeight: 600, textTransform: 'none', '&:hover': { bgcolor: '#DC2626' } }}
          >
            Discard & Leave
          </Button>
        </DialogActions>
      </Dialog>

      {/* Feedback Toast */}
      <Snackbar
        open={Boolean(successToast)}
        autoHideDuration={3000}
        onClose={() => setSuccessToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="success" sx={{ bgcolor: '#059669', color: 'white', fontWeight: 600 }}>
          {successToast}
        </Alert>
      </Snackbar>

      {/* Error Alert */}
      {errorMessage && (
        <Snackbar
          open={Boolean(errorMessage)}
          autoHideDuration={5000}
          onClose={() => setErrorMessage(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert severity="error" sx={{ bgcolor: '#DC2626', color: 'white', fontWeight: 600 }}>
            {errorMessage}
          </Alert>
        </Snackbar>
      )}
    </Box>
  );
};
