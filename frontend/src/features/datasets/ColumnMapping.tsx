import React, { useState } from 'react';
import {
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

import { Dataset } from '../../types/dataset';
import { Template } from '../../types/template';
import { updateColumnMapping } from '../../services/datasetService';
import { CFButton } from '../../components/ui/CFButton';
import { CFBadge } from '../../components/ui/CFBadge';

interface ColumnMappingProps {
  projectId: string;
  dataset: Dataset;
  templates: Template[];
  onMappingUpdated: (updatedDataset: Dataset) => void;
}

const CERTIFICATE_FIELDS = [
  { key: 'recipient_name', label: 'Recipient Name', required: true, description: 'Full name printed on certificate' },
  { key: 'certificate_id', label: 'Certificate ID / Number', required: true, description: 'Unique identifier or serial' },
  { key: 'course_name', label: 'Course / Event Name', required: false, description: 'Title of the workshop or course' },
  { key: 'date', label: 'Date of Issue', required: false, description: 'Completion or issue date' },
  { key: 'organization_name', label: 'Organization Name', required: false, description: 'Issuer or institution title' },
  { key: 'custom_text', label: 'Custom Text / Remarks', required: false, description: 'Additional grade, track, or remarks' },
];

export const ColumnMapping: React.FC<ColumnMappingProps> = ({
  projectId,
  dataset,
  templates,
  onMappingUpdated,
}) => {
  const [mapping, setMapping] = useState<Record<string, string>>(
    dataset.column_mapping || {}
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    dataset.template_id || ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFieldChange = (columnHeader: string, targetField: string) => {
    setMapping((prev) => {
      const updated = { ...prev };
      if (!targetField) {
        delete updated[columnHeader];
      } else {
        // If targetField is already assigned to another column, unassign it to avoid conflicts
        Object.keys(updated).forEach((k) => {
          if (updated[k] === targetField && k !== columnHeader) {
            delete updated[k];
          }
        });
        updated[columnHeader] = targetField;
      }
      return updated;
    });
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);
      const updated = await updateColumnMapping(projectId, dataset.id, {
        template_id: selectedTemplateId || null,
        column_mapping: mapping,
      });
      onMappingUpdated(updated);
      setSuccess('Column mapping saved successfully!');
    } catch (err: any) {
      setError(err.message || 'Failed to save column mapping.');
    } finally {
      setIsSaving(false);
    }
  };

  // Check which required fields are mapped
  const mappedTargets = new Set(Object.values(mapping));
  const isRecipientMapped = mappedTargets.has('recipient_name');
  const isCertIdMapped = mappedTargets.has('certificate_id');

  return (
    <Box>
      {/* Header & Save Action */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Box display="flex" alignItems="center" gap={1}>
            <AutoFixHighIcon sx={{ color: 'var(--cf-accent-primary)', fontSize: 20 }} />
            <Typography variant="subtitle1" fontWeight={700} color="white">
              Column Mapping & Template Link
            </Typography>
          </Box>
          <Typography variant="body2" color="var(--cf-text-muted)" mt={0.5}>
            Map your spreadsheet columns to CertificateFlow template fields.
          </Typography>
        </Box>

        <CFButton
          variant="primary"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          loading={isSaving}
          disabled={isSaving}
        >
          Save Mapping
        </CFButton>
      </Box>

      {/* Alerts */}
      {error && (
        <Alert severity="error" sx={{ mb: 2, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5', borderRadius: '10px' }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2, bgcolor: 'rgba(16, 185, 129, 0.15)', color: '#34D399', borderRadius: '10px' }}>
          {success}
        </Alert>
      )}

      {(!isRecipientMapped || !isCertIdMapped) && (
        <Alert severity="warning" sx={{ mb: 3, bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#FCD34D', borderRadius: '10px' }}>
          <strong>Required Mappings Missing:</strong> Please ensure both{' '}
          <code className="bg-amber-950/50 px-1 py-0.5 rounded text-amber-300">Recipient Name</code> and{' '}
          <code className="bg-amber-950/50 px-1 py-0.5 rounded text-amber-300">Certificate ID</code> are mapped before validating.
        </Alert>
      )}

      {/* Optional Template Association */}
      <Box p={2.5} bgcolor="rgba(16, 19, 26, 0.7)" borderRadius="14px" border="1px solid var(--cf-border)" mb={3}>
        <Typography variant="overline" color="var(--cf-text-muted)" fontWeight={700} letterSpacing="0.08em">
          Linked Certificate Template
        </Typography>
        <FormControl fullWidth size="small" sx={{ mt: 1 }}>
          <InputLabel sx={{ color: 'var(--cf-text-muted)' }}>Select Project Template</InputLabel>
          <Select
            value={selectedTemplateId}
            label="Select Project Template"
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            sx={{
              color: 'white',
              bgcolor: 'rgba(8, 9, 13, 0.6)',
              borderRadius: '10px',
              '& fieldset': { borderColor: 'var(--cf-border)' },
              '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
              '& .MuiSvgIcon-root': { color: 'var(--cf-text-muted)' },
            }}
          >
            <MenuItem value="">
              <em>None (Unlinked)</em>
            </MenuItem>
            {templates.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.name} ({t.fields?.length || 0} configured fields)
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Column Mapping Grid */}
      <Typography variant="overline" color="var(--cf-text-muted)" fontWeight={700} letterSpacing="0.08em" display="block" mb={1.5}>
        Spreadsheet Columns ({dataset.headers.length})
      </Typography>

      <Box display="flex" flexDirection="column" gap={1.5}>
        {dataset.headers.map((col) => {
          const currentTarget = mapping[col] || '';

          return (
            <Box
              key={col}
              sx={{
                p: 2,
                bgcolor: 'rgba(16, 19, 26, 0.6)',
                borderRadius: '12px',
                border: `1px solid ${currentTarget ? 'rgba(99, 102, 241, 0.3)' : 'var(--cf-border)'}`,
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                alignItems: { xs: 'flex-start', md: 'center' },
                justifyContent: 'space-between',
                gap: 2,
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: 'rgba(99, 102, 241, 0.4)',
                  bgcolor: 'rgba(16, 19, 26, 0.8)',
                },
              }}
            >
              {/* Left: Spreadsheet Column */}
              <Box>
                <Typography variant="body2" fontWeight={700} color="white">
                  {col}
                </Typography>
                <Typography variant="caption" color="var(--cf-text-muted)">
                  Spreadsheet Header
                </Typography>
              </Box>

              {/* Center: Mapping Indicator */}
              <Box display="flex" alignItems="center" gap={1} color="var(--cf-text-muted)">
                <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
                  maps to
                </Typography>
                {currentTarget && (
                  <CheckCircleOutlineIcon sx={{ fontSize: 16, color: '#34D399' }} />
                )}
              </Box>

              {/* Right: Target Field Selector */}
              <FormControl size="small" sx={{ minWidth: 260 }}>
                <InputLabel sx={{ color: 'var(--cf-text-muted)' }}>Certificate Field</InputLabel>
                <Select
                  value={currentTarget}
                  label="Certificate Field"
                  onChange={(e) => handleFieldChange(col, e.target.value)}
                  sx={{
                    color: 'white',
                    bgcolor: 'rgba(8, 9, 13, 0.6)',
                    borderRadius: '8px',
                    '& fieldset': { borderColor: 'var(--cf-border)' },
                    '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
                    '& .MuiSvgIcon-root': { color: 'var(--cf-text-muted)' },
                  }}
                >
                  <MenuItem value="">
                    <em>(Do Not Map)</em>
                  </MenuItem>
                  {CERTIFICATE_FIELDS.map((f) => (
                    <MenuItem key={f.key} value={f.key}>
                      <Box display="flex" alignItems="center" justifyContent="space-between" width="100%" gap={2}>
                        <span>{f.label}</span>
                        {f.required && (
                          <CFBadge variant="danger" size="sm" label="Required" />
                        )}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
