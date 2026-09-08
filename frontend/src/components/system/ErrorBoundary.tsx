import { Component, ErrorInfo, ReactNode } from 'react';
import { Box, Button, Card, CardContent, Typography, Stack } from '@mui/material';
import { AlertTriangle, RefreshCw, Home, ChevronDown } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    // Log safe diagnostic information without leaking user tokens or state
    console.error('Uncaught component error in UI boundary:', {
      name: error?.name,
      message: error?.message,
      componentStack: errorInfo?.componentStack,
    });
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleGoHome = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null, showDetails: false });
    window.location.href = '/dashboard';
  };

  private toggleDetails = (): void => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0a0f1d',
            p: 3,
          }}
        >
          <Card
            sx={{
              maxWidth: 640,
              width: '100%',
              backgroundColor: '#111827',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 3,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
              p: 2,
            }}
          >
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Box
                sx={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  color: '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px auto',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                }}
              >
                <AlertTriangle size={32} />
              </Box>

              <Typography variant="h5" sx={{ fontWeight: 700, color: '#f8fafc', mb: 1 }}>
                Something went wrong
              </Typography>

              <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2, lineHeight: 1.6 }}>
                An unexpected client error occurred. The application state has been protected.
                You can reload the page or return to the dashboard.
              </Typography>

              {this.state.error && (
                <Box
                  sx={{
                    mb: 3,
                    p: 2,
                    borderRadius: 2,
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    textAlign: 'left',
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      fontFamily: 'monospace',
                      color: '#f87171',
                      fontWeight: 600,
                      wordBreak: 'break-word',
                    }}
                  >
                    {this.state.error.name}: {this.state.error.message}
                  </Typography>

                  <Button
                    size="small"
                    onClick={this.toggleDetails}
                    sx={{
                      mt: 1,
                      textTransform: 'none',
                      fontSize: '0.75rem',
                      color: '#cbd5e1',
                      p: 0,
                    }}
                    endIcon={<ChevronDown size={14} />}
                  >
                    {this.state.showDetails ? 'Hide Stack Trace' : 'Show Diagnostic Trace'}
                  </Button>

                  {this.state.showDetails && (
                    <Box
                      component="pre"
                      sx={{
                        mt: 1.5,
                        p: 1.5,
                        maxHeight: 200,
                        overflowY: 'auto',
                        fontSize: '0.7rem',
                        fontFamily: 'monospace',
                        color: '#94a3b8',
                        backgroundColor: '#090d16',
                        borderRadius: 1,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {this.state.error.stack || this.state.errorInfo?.componentStack || 'No stack trace available.'}
                    </Box>
                  )}
                </Box>
              )}

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<RefreshCw size={18} />}
                  onClick={this.handleReload}
                  sx={{
                    px: 3,
                    py: 1.2,
                    borderRadius: 2,
                    fontWeight: 600,
                    textTransform: 'none',
                  }}
                >
                  Reload Page
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Home size={18} />}
                  onClick={this.handleGoHome}
                  sx={{
                    px: 3,
                    py: 1.2,
                    borderRadius: 2,
                    color: '#94a3b8',
                    borderColor: '#334155',
                    fontWeight: 600,
                    textTransform: 'none',
                    '&:hover': {
                      borderColor: '#64748b',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    },
                  }}
                >
                  Go to Dashboard
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      );
    }

    return this.props.children;
  }
}

