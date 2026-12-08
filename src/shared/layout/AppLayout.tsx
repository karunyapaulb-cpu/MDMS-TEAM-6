import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import useAuth from
  "../../features/auth/hooks/useAuth";
import "./workspace.css";

export default function AppLayout() {

  const [open, setOpen] = useState(false);


  const { user } = useAuth();

  const role =
    user?.role === "Enterprise"
      ? "enterprise"
      : user?.role === "ZoneAdmin"
      ? "zone"
      : "user";

  useEffect(() => {
    sessionStorage.setItem("mdms-role", role);
  }, [role]);

  return (
    <div className="app-layout workspace-shell">
      <Sidebar role={role} open={open} onClose={() => setOpen(false)} />

      <div className="main-area">
        <Header onMenuClick={() => setOpen(!open)} />

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
