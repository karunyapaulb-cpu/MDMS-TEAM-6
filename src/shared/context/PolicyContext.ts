import { createContext } from "react";

import type {
  EnterprisePolicy,
} from "../../services/policyService";

export const defaultPolicy: EnterprisePolicy = {
  retentionDays: 365,
  auditRetentionDays: 180,
  autoLogoutMinutes: 30,
  timeZone: "Asia/Kolkata",
  language: "English",
  currency: "INR",
};

export interface PolicyContextValue {
  policy: EnterprisePolicy;
  loading: boolean;
  refresh: () => Promise<void>;
}

export const PolicyContext =
  createContext<PolicyContextValue>({
    policy: defaultPolicy,
    loading: true,
    refresh: async () => {},
  });
