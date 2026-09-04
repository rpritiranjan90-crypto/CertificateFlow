import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Paper,
  TextField,
  Button,
  CircularProgress,
  Stack,
  Divider,
  InputAdornment,
  Alert,
} from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import SearchIcon from '@mui/icons-material/Search';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import SchoolIcon from '@mui/icons-material/School';
import BusinessIcon from '@mui/icons-material/Business';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import BadgeIcon from '@mui/icons-material/Badge';

import { verifyCertificatePublicly } from '../../services/verificationService';
import { PublicVerificationResponse } from '../../types/verification';

export const PublicVerificationPage: React.FC = () => {
  const { verificationCode: paramCode } = useParams<{ verificationCode?: string }>();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(paramCode || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicVerificationResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const performVerification = async (codeToVerify: string, method: 'qr' | 'code' = 'code') => {
    const clean = codeToVerify.trim();
    if (!clean) return;

    setLoading(true);
    setErrorMessage(null);
    try {
      const resp = await verifyCertificatePublicly(clean, method);
      setResult(resp);
    } catch (err: any) {
      setResult(null);
      setErrorMessage(err?.message || 'Verification service temporarily unavailable. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramCode) {
      setInputCode(paramCode);
      performVerification(paramCode, 'qr');
    }
  }, [paramCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputCode.trim()) {
      navigate(`/verify/${encodeURIComponent(inputCode.trim())}`);
      performVerification(inputCode.trim(), 'code');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#0B0F19',
        color: '#F8FAFC',
        py: { xs: 4, md: 8 },
        px: 2,
        backgroundImage: 'radial-gradient(ellipse at 50% 10%, rgba(99, 102, 241, 0.12) 0%, transparent 60%)',
      }}
    >
      <Container maxWidth="md">
        {/* Brand Header */}
        <Box textAlign="center" mb={{ xs: 4, md: 6 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center" mb={1}>
            <WorkspacePremiumIcon sx={{ fontSize: 36, color: '#6366F1' }} />
            <Typography variant="h4" fontWeight={800} letterSpacing="-0.02em">
              Certificate<span style={{ color: '#6366F1' }}>Flow</span>
            </Typography>
          </Stack>
          <Typography variant="subtitle1" color="#94A3B8" fontWeight={500}>
            Official Public Certificate Verification Portal
          </Typography>
        </Box>

        {/* Verification Code Search Input */}
        <Paper
          elevation={0}
          component="form"
          onSubmit={handleSubmit}
          sx={{
            p: 2,
            mb: 4,
            bgcolor: '#131C2E',
            border: '1px solid #1E293B',
            borderRadius: 3,
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center">
            <TextField
              fullWidth
              size="medium"
              placeholder="Enter Certificate Verification Code (e.g., CF-XXXXXXXX)"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <QrCodeScannerIcon sx={{ color: '#6366F1' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  bgcolor: '#0B0F19',
                  borderRadius: 2,
                  color: 'white',
                  fontFamily: 'monospace',
                  letterSpacing: '0.05em',
                  fontWeight: 600,
                  '& fieldset': { borderColor: '#334155' },
                  '&:hover fieldset': { borderColor: '#6366F1' },
                  '&.Mui-focused fieldset': { borderColor: '#6366F1' },
                },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={loading || !inputCode.trim()}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SearchIcon />}
              sx={{
                px: 4,
                py: 1.6,
                minWidth: { xs: '100%', sm: 140 },
                borderRadius: 2,
                bgcolor: '#6366F1',
                fontWeight: 700,
                textTransform: 'none',
                fontSize: '0.95rem',
                '&:hover': { bgcolor: '#4F46E5' },
              }}
            >
              {loading ? 'Verifying' : 'Verify'}
            </Button>
          </Stack>
        </Paper>

        {/* Error Alert */}
        {errorMessage && (
          <Alert severity="error" sx={{ mb: 4, borderRadius: 2, bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#F87171' }}>
            {errorMessage}
          </Alert>
        )}

        {/* Loading Skeleton / Spinner */}
        {loading && (
          <Box textAlign="center" py={8}>
            <CircularProgress size={48} sx={{ color: '#6366F1', mb: 2 }} />
            <Typography variant="body1" color="#94A3B8" fontWeight={500}>
              Verifying cryptographic authenticity with secure registry...
            </Typography>
          </Box>
        )}

        {/* Verification Result Cards */}
        {!loading && result && (
          <Box>
            {/* STATE 1: VALID */}
            {result.status === 'valid' && result.certificate && (
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3, sm: 5 },
                  bgcolor: '#131C2E',
                  border: '1px solid #10B981',
                  borderRadius: 4,
                  boxShadow: '0 20px 40px -15px rgba(16, 185, 129, 0.2)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Status Banner */}
                <Box textAlign="center" mb={4}>
                  <VerifiedIcon sx={{ fontSize: 64, color: '#10B981', mb: 1 }} />
                  <Typography variant="h5" fontWeight={800} color="#10B981" letterSpacing="-0.01em">
                    CERTIFICATE AUTHENTIC & VALID
                  </Typography>
                  <Typography variant="body2" color="#94A3B8" mt={0.5}>
                    This certificate has been issued and verified via CertificateFlow registry.
                  </Typography>
                </Box>

                <Divider sx={{ borderColor: '#1E293B', mb: 4 }} />

                {/* Certificate Details Grid */}
                <Stack spacing={3}>
                  <Box display="flex" alignItems="center" gap={2}>
                    <BadgeIcon sx={{ color: '#6366F1', fontSize: 28 }} />
                    <Box>
                      <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                        Recipient Name
                      </Typography>
                      <Typography variant="h6" fontWeight={700} color="white">
                        {result.certificate.recipient_name}
                      </Typography>
                    </Box>
                  </Box>

                  <Box display="flex" alignItems="center" gap={2}>
                    <SchoolIcon sx={{ color: '#38BDF8', fontSize: 28 }} />
                    <Box>
                      <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                        Course / Program
                      </Typography>
                      <Typography variant="h6" fontWeight={600} color="#E2E8F0">
                        {result.certificate.course_name || 'Certificate of Completion'}
                      </Typography>
                    </Box>
                  </Box>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} justifyContent="space-between">
                    <Box display="flex" alignItems="center" gap={2}>
                      <BusinessIcon sx={{ color: '#F59E0B', fontSize: 28 }} />
                      <Box>
                        <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                          Issuing Organization
                        </Typography>
                        <Typography variant="body1" fontWeight={600} color="#CBD5E1">
                          {result.certificate.organization_name || 'CertificateFlow'}
                        </Typography>
                      </Box>
                    </Box>

                    {result.certificate.issue_date && (
                      <Box display="flex" alignItems="center" gap={2}>
                        <CalendarMonthIcon sx={{ color: '#A855F7', fontSize: 28 }} />
                        <Box>
                          <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                            Issue Date
                          </Typography>
                          <Typography variant="body1" fontWeight={600} color="#CBD5E1">
                            {result.certificate.issue_date}
                          </Typography>
                        </Box>
                      </Box>
                    )}
                  </Stack>

                  <Box
                    sx={{
                      p: 2,
                      bgcolor: '#0B0F19',
                      borderRadius: 2,
                      border: '1px solid #1E293B',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                    }}
                  >
                    <Typography variant="caption" color="#64748B" fontWeight={600}>
                      Official Certificate ID:
                    </Typography>
                    <Typography variant="body2" fontFamily="monospace" fontWeight={700} color="#38BDF8">
                      {result.certificate.certificate_id}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            )}

            {/* STATE 2: REVOKED */}
            {result.status === 'revoked' && (
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3, sm: 5 },
                  bgcolor: '#131C2E',
                  border: '1px solid #EF4444',
                  borderRadius: 4,
                  boxShadow: '0 20px 40px -15px rgba(239, 68, 68, 0.2)',
                  textAlign: 'center',
                }}
              >
                <WarningAmberIcon sx={{ fontSize: 64, color: '#EF4444', mb: 1 }} />
                <Typography variant="h5" fontWeight={800} color="#EF4444" letterSpacing="-0.01em">
                  CERTIFICATE REVOKED
                </Typography>
                <Typography variant="body1" color="#CBD5E1" mt={1} fontWeight={500}>
                  This certificate has been revoked by the issuing authority and is no longer valid.
                </Typography>

                {result.revocation_reason && (
                  <Box
                    sx={{
                      mt: 3,
                      p: 2,
                      bgcolor: 'rgba(239, 68, 68, 0.08)',
                      borderRadius: 2,
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      textAlign: 'left',
                    }}
                  >
                    <Typography variant="caption" color="#F87171" fontWeight={700} textTransform="uppercase">
                      Revocation Reason:
                    </Typography>
                    <Typography variant="body2" color="#FCA5A5" mt={0.5}>
                      {result.revocation_reason}
                    </Typography>
                  </Box>
                )}

                {result.revoked_at && (
                  <Typography variant="caption" color="#64748B" display="block" mt={2}>
                    Revoked on: {new Date(result.revoked_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                  </Typography>
                )}
              </Paper>
            )}

            {/* STATE 3: NOT FOUND */}
            {result.status === 'not_found' && (
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3, sm: 5 },
                  bgcolor: '#131C2E',
                  border: '1px solid #334155',
                  borderRadius: 4,
                  textAlign: 'center',
                }}
              >
                <HelpOutlineIcon sx={{ fontSize: 64, color: '#94A3B8', mb: 1 }} />
                <Typography variant="h5" fontWeight={800} color="#F1F5F9">
                  CERTIFICATE NOT FOUND
                </Typography>
                <Typography variant="body1" color="#94A3B8" mt={1}>
                  The verification code could not be found in our official registry.
                </Typography>
                <Typography variant="body2" color="#64748B" mt={1}>
                  Please verify that you entered the code accurately or scanned a valid CertificateFlow QR code.
                </Typography>
              </Paper>
            )}

            {/* STATE 4: INVALID */}
            {result.status === 'invalid' && (
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3, sm: 5 },
                  bgcolor: '#131C2E',
                  border: '1px solid #EF4444',
                  borderRadius: 4,
                  textAlign: 'center',
                }}
              >
                <WarningAmberIcon sx={{ fontSize: 64, color: '#F87171', mb: 1 }} />
                <Typography variant="h5" fontWeight={800} color="#F87171">
                  INVALID VERIFICATION CODE
                </Typography>
                <Typography variant="body1" color="#CBD5E1" mt={1}>
                  The format of the verification code is invalid.
                </Typography>
              </Paper>
            )}
          </Box>
        )}

        {/* Footer info */}
        <Box textAlign="center" mt={8}>
          <Typography variant="caption" color="#475569">
            Protected by CertificateFlow Cryptographic Verification Engine &copy; {new Date().getFullYear()}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};
