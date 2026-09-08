import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  TextField,
  InputAdornment,
  Alert,
  Stack,
  Divider,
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
import { CFButton } from '../../components/ui/CFButton';
import { CFCard } from '../../components/ui/CFCard';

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
        bgcolor: 'var(--cf-bg)',
        color: 'var(--cf-text-primary)',
        py: { xs: 4, md: 8 },
        px: 2,
        backgroundImage: 'radial-gradient(ellipse at 50% 10%, rgba(99, 102, 241, 0.15) 0%, transparent 60%)',
      }}
    >
      <Container maxWidth="md">
        {/* Brand Header */}
        <Box textAlign="center" mb={{ xs: 4, md: 6 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center" mb={1}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <WorkspacePremiumIcon sx={{ fontSize: 24, color: 'white' }} />
            </div>
            <Typography variant="h4" fontWeight={800} letterSpacing="-0.02em" color="white">
              Certificate<span style={{ color: 'var(--cf-accent-primary)' }}>Flow</span>
            </Typography>
          </Stack>
          <Typography variant="subtitle1" color="var(--cf-text-muted)" fontWeight={500}>
            Official Cryptographic Certificate Verification Portal
          </Typography>
        </Box>

        {/* Verification Code Search Input */}
        <CFCard className="p-3 mb-6">
          <form onSubmit={handleSubmit}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center">
              <TextField
                fullWidth
                size="medium"
                placeholder="Enter Verification Code (e.g., CF-XXXXXXXX)"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <QrCodeScannerIcon sx={{ color: 'var(--cf-accent-primary)' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: 'rgba(8, 9, 13, 0.7)',
                    borderRadius: '10px',
                    color: 'white',
                    fontFamily: 'monospace',
                    letterSpacing: '0.05em',
                    fontWeight: 600,
                    '& fieldset': { borderColor: 'var(--cf-border)' },
                    '&:hover fieldset': { borderColor: 'var(--cf-accent-primary)' },
                    '&.Mui-focused fieldset': { borderColor: 'var(--cf-accent-primary)' },
                  },
                }}
              />
              <CFButton
                type="submit"
                variant="primary"
                disabled={loading || !inputCode.trim()}
                loading={loading}
                startIcon={<SearchIcon />}
                className="min-w-[140px] py-3 text-sm font-bold w-full sm:w-auto"
              >
                Verify
              </CFButton>
            </Stack>
          </form>
        </CFCard>

        {/* Error Alert */}
        {errorMessage && (
          <Alert
            severity="error"
            sx={{
              mb: 4,
              borderRadius: '12px',
              bgcolor: 'rgba(239, 68, 68, 0.1)',
              color: '#F87171',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
          >
            {errorMessage}
          </Alert>
        )}

        {/* Verification Result Cards */}
        {!loading && result && (
          <Box>
            {/* STATE 1: VALID */}
            {result.status === 'valid' && result.certificate && (
              <CFCard
                enableTilt
                className="p-6 md:p-8 border-emerald-500/40 bg-emerald-950/10 shadow-[0_20px_50px_-15px_rgba(16,185,129,0.2)] relative overflow-hidden"
              >
                {/* Status Banner */}
                <Box textAlign="center" mb={4}>
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                    <VerifiedIcon sx={{ fontSize: 40, color: '#34D399' }} />
                  </div>
                  <Typography variant="h5" fontWeight={800} color="#34D399" letterSpacing="-0.01em">
                    CERTIFICATE AUTHENTIC & VALID
                  </Typography>
                  <Typography variant="body2" color="var(--cf-text-muted)" mt={0.5}>
                    This credential has been verified against the immutable CertificateFlow registry.
                  </Typography>
                </Box>

                <Divider sx={{ borderColor: 'var(--cf-border)', mb: 4 }} />

                {/* Certificate Details Grid */}
                <Stack spacing={3}>
                  <Box display="flex" alignItems="center" gap={2}>
                    <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                      <BadgeIcon />
                    </div>
                    <Box>
                      <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase">
                        Recipient Name
                      </Typography>
                      <Typography variant="h6" fontWeight={700} color="white">
                        {result.certificate.recipient_name}
                      </Typography>
                    </Box>
                  </Box>

                  <Box display="flex" alignItems="center" gap={2}>
                    <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
                      <SchoolIcon />
                    </div>
                    <Box>
                      <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase">
                        Course / Program
                      </Typography>
                      <Typography variant="h6" fontWeight={600} color="#E2E8F0">
                        {result.certificate.course_name || 'Certificate of Completion'}
                      </Typography>
                    </Box>
                  </Box>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} justifyContent="space-between">
                    <Box display="flex" alignItems="center" gap={2}>
                      <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                        <BusinessIcon />
                      </div>
                      <Box>
                        <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase">
                          Issuing Organization
                        </Typography>
                        <Typography variant="body1" fontWeight={600} color="#CBD5E1">
                          {result.certificate.organization_name || 'CertificateFlow'}
                        </Typography>
                      </Box>
                    </Box>

                    {result.certificate.issue_date && (
                      <Box display="flex" alignItems="center" gap={2}>
                        <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
                          <CalendarMonthIcon />
                        </div>
                        <Box>
                          <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={700} textTransform="uppercase">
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
                      bgcolor: 'rgba(8, 9, 13, 0.7)',
                      borderRadius: '12px',
                      border: '1px solid var(--cf-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                    }}
                  >
                    <Typography variant="caption" color="var(--cf-text-muted)" fontWeight={600}>
                      Official Certificate ID:
                    </Typography>
                    <Typography variant="body2" fontFamily="monospace" fontWeight={700} color="#38BDF8">
                      {result.certificate.certificate_id}
                    </Typography>
                  </Box>
                </Stack>
              </CFCard>
            )}

            {/* STATE 2: REVOKED */}
            {result.status === 'revoked' && (
              <CFCard className="p-6 md:p-8 border-rose-500/40 bg-rose-950/10 text-center">
                <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-500/30 flex items-center justify-center mx-auto mb-3">
                  <WarningAmberIcon sx={{ fontSize: 40, color: '#EF4444' }} />
                </div>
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
                      bgcolor: 'rgba(239, 68, 68, 0.1)',
                      borderRadius: '10px',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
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
                  <Typography variant="caption" color="var(--cf-text-muted)" display="block" mt={2}>
                    Revoked on: {new Date(result.revoked_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                  </Typography>
                )}
              </CFCard>
            )}

            {/* STATE 3: NOT FOUND */}
            {result.status === 'not_found' && (
              <CFCard className="p-8 text-center border-dashed">
                <HelpOutlineIcon sx={{ fontSize: 52, color: 'var(--cf-text-muted)', mb: 1.5 }} />
                <Typography variant="h5" fontWeight={800} color="white">
                  CERTIFICATE NOT FOUND
                </Typography>
                <Typography variant="body2" color="var(--cf-text-muted)" mt={1} maxWidth={400} mx="auto">
                  The verification code could not be found in our official registry. Please check the code or scan a valid QR code.
                </Typography>
              </CFCard>
            )}

            {/* STATE 4: INVALID */}
            {result.status === 'invalid' && (
              <CFCard className="p-8 text-center border-rose-500/30">
                <WarningAmberIcon sx={{ fontSize: 52, color: '#F87171', mb: 1.5 }} />
                <Typography variant="h5" fontWeight={800} color="#F87171">
                  INVALID VERIFICATION CODE
                </Typography>
                <Typography variant="body2" color="var(--cf-text-muted)" mt={1}>
                  The format of the verification code is invalid.
                </Typography>
              </CFCard>
            )}
          </Box>
        )}

        {/* Footer info */}
        <Box textAlign="center" mt={8}>
          <Typography variant="caption" color="var(--cf-text-muted)">
            Protected by CertificateFlow Cryptographic Verification Engine &copy; {new Date().getFullYear()}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};
export default PublicVerificationPage;
