import { Navigate, Outlet } from "react-router-dom";

import useAuth from "../hooks/useAuth";
import type { Role } from "../types/auth";

interface Props {
  roles: Role[];
}

export default function RoleGuard({ roles }: Props) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  console.log("Logged-in role:", user.role);
  console.log("Allowed roles:", roles);

  if (!roles.includes(user.role)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
}