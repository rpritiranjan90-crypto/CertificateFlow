import { fetchApi } from './api';
import {
  PublicVerificationResponse,
  PublicVerificationStatusResponse,
  VerificationHistoryResponse,
} from '../types/verification';
import { Certificate } from '../types/certificate';

/**
 * Public unauthenticated verification endpoint
 */
export const verifyCertificatePublicly = async (
  verificationCode: string,
  method: 'qr' | 'code' | 'api' = 'qr'
): Promise<PublicVerificationResponse> => {
  const cleanCode = encodeURIComponent(verificationCode.trim());
  return fetchApi<PublicVerificationResponse>(
    `/api/v1/verify/${cleanCode}?method=${method}`,
    { method: 'GET' }
  );
};

/**
 * Public minimal status verification endpoint
 */
export const getCertificateVerificationStatus = async (
  verificationCode: string
): Promise<PublicVerificationStatusResponse> => {
  const cleanCode = encodeURIComponent(verificationCode.trim());
  return fetchApi<PublicVerificationStatusResponse>(
    `/api/v1/verify/${cleanCode}/status`,
    { method: 'GET' }
  );
};

/**
 * Authenticated owner revocation
 */
export const revokeCertificate = async (
  projectId: string,
  certificateId: string,
  reason?: string
): Promise<Certificate> => {
  return fetchApi<Certificate>(
    `/api/v1/projects/${projectId}/certificates/${certificateId}/revoke`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }
  );
};

/**
 * Authenticated owner restore
 */
export const restoreCertificate = async (
  projectId: string,
  certificateId: string
): Promise<Certificate> => {
  return fetchApi<Certificate>(
    `/api/v1/projects/${projectId}/certificates/${certificateId}/restore`,
    {
      method: 'POST',
    }
  );
};

/**
 * Authenticated owner verification audit logs for a single certificate
 */
export const getCertificateVerificationHistory = async (
  projectId: string,
  certificateId: string,
  page: number = 1,
  pageSize: number = 20
): Promise<VerificationHistoryResponse> => {
  const query = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  return fetchApi<VerificationHistoryResponse>(
    `/api/v1/projects/${projectId}/certificates/${certificateId}/verification-history?${query.toString()}`,
    { method: 'GET' }
  );
};

/**
 * Authenticated owner project-wide verification audit logs
 */
export const getProjectVerificationHistory = async (
  projectId: string,
  page: number = 1,
  pageSize: number = 20
): Promise<VerificationHistoryResponse> => {
  const query = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  return fetchApi<VerificationHistoryResponse>(
    `/api/v1/projects/${projectId}/verification-history?${query.toString()}`,
    { method: 'GET' }
  );
};
