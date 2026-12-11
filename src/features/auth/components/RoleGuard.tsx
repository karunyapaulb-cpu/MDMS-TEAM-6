import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router-dom";

import useAuth from "../hooks/useAuth";
import type { Role } from "../types/auth";

interface Props {
  roles: Role[];
}

export default function RoleGuard({ roles }: Props) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();

  if (loading) {
    return <div>{t("Loading session...")}</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }


  if (!roles.includes(user.role)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
}
