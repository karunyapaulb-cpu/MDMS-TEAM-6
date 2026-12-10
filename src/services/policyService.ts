import http from "./http";

export interface EnterprisePolicy {
  retentionDays: number;
  auditRetentionDays: number;
  autoLogoutMinutes: number;
  timeZone: string;
  language: string;
  currency: string;
}

export async function getPolicies(signal?: AbortSignal):
  Promise<EnterprisePolicy> {
  const response =
    await http.get<EnterprisePolicy>(
      "/policies",
      { signal, timeout: 5000 },
    );

  return response.data;
}
