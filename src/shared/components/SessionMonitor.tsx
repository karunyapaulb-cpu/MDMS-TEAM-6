import { useCallback } from "react";

import { useNavigate } from "react-router-dom";

import useAuth from "../../features/auth/hooks/useAuth";

import usePolicy from "../hooks/usePolicy";

import useIdleLogout from "../hooks/useIdleLogout";

export default function SessionMonitor() {
  const { user, logout } = useAuth();

  const { policy, loading } = usePolicy();

  const navigate = useNavigate();

  const expireSession = useCallback(async () => {
    try {
      await logout(true);
    } finally {
      navigate(
        "/session-expired",
        { replace: true },
      );
    }
  }, [logout, navigate]);

  useIdleLogout(
    loading ? undefined : user?.id,

    policy.autoLogoutMinutes,

    () => {
      void expireSession();
    },
  );

  return null;
}
