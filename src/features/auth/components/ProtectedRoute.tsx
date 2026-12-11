import { useTranslation } from "react-i18next";
import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import useAuth from "../hooks/useAuth";

export default function ProtectedRoute() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();

  const location = useLocation();

  if (loading) {
    return <div>{t("Loading session...")}</div>;
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  return <Outlet />;
}