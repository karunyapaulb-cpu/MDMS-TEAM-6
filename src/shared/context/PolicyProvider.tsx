import { POLLING_INTERVAL } from "../constants/appConstants";
import { useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import useAuth from "../../features/auth/hooks/useAuth";
import { getPolicies, type EnterprisePolicy } from "../../services/policyService";
import { getLocale } from "../utils/formatters";
import { PolicyContext, defaultPolicy } from "./PolicyContext";

export default function PolicyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const { i18n } = useTranslation();
  const [result, setResult] = useState<{ userId: number; policy: EnterprisePolicy }>();
  const pending = useRef<AbortController>(undefined);

  const refresh = useCallback(async () => {
    if (userId == null) return;

    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;

    try {
      const policy = await getPolicies(request.signal);
      if (!request.signal.aborted) setResult({ userId, policy });
    } catch {
      if (!request.signal.aborted) {
        setResult((previous) => previous?.userId === userId
          ? previous
          : { userId, policy: defaultPolicy });
      }
    }
  }, [userId]);

  useEffect(() => {
    if (userId == null) return;

    const initial = window.setTimeout(refresh, 0);
    const timer = window.setInterval(refresh, POLLING_INTERVAL.POLICY);
    window.addEventListener("mdms-policies-changed", refresh);
    return () => {
      pending.current?.abort();
      window.clearTimeout(initial);
      window.clearInterval(timer);
      window.removeEventListener("mdms-policies-changed", refresh);
    };
  }, [refresh, userId]);

  const activePolicy = result?.userId === userId ? result?.policy : undefined;
  useEffect(() => {
    if (!activePolicy || localStorage.getItem("mdms-language")) return;

    const language = getLocale(activePolicy.language).split("-")[0];
    if (i18n.language !== language && i18n.hasResourceBundle(language, "translation")) {
      void i18n.changeLanguage(language);
    }
  }, [activePolicy, i18n]);

  return (
    <PolicyContext.Provider value={{
      policy: activePolicy ?? defaultPolicy,
      loading: userId != null && !activePolicy,
      refresh,
    }}>
      {children}
    </PolicyContext.Provider>
  );
}
