import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import useAuth from "../../features/auth/hooks/useAuth";
import SessionMonitor from "../components/SessionMonitor";
import { ROLES } from "../constants/appConstants";
import useDialogAccessibility from "../hooks/useDialogAccessibility";
import useMediaQuery from "../hooks/useMediaQuery";
import Header from "./Header";
import Sidebar from "./Sidebar";
import "./workspace.css";

const mobileQuery = "(max-width: 1024px)";

export default function AppLayout() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const mobile = useMediaQuery(mobileQuery);
  const [openedPath, setOpenedPath] = useState<string>();
  const open = mobile && openedPath === pathname;
  const close = useCallback(() => setOpenedPath(undefined), []);
  const drawerRef = useDialogAccessibility(open, close);
  const role = user?.role === ROLES.ENTERPRISE ? "enterprise"
    : user?.role === ROLES.ZONE_ADMIN ? "zone" : "user";

  useEffect(() => {
    sessionStorage.setItem("mdms-role", role);
  }, [role]);

  useEffect(() => {
    const media = window.matchMedia(mobileQuery);
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, [close]);

  return (
    <div className="app-layout workspace-shell">
      <a className="skip-link" href="#main-content" inert={open}
        onClick={(event) => {
          const content = document.getElementById("main-content");
          if (!content) return;
          event.preventDefault();
          content.focus();
          content.scrollIntoView({ block: "start" });
        }}>
        {t("Skip to main content")}
      </a>
      <SessionMonitor />
      {open && <div className="mobile-sidebar-overlay" aria-hidden="true" onClick={close} />}
      <Sidebar role={role} mobile={mobile} open={open} onClose={close} drawerRef={drawerRef} />

      <div className="main-area" inert={open}>
        <Header mobile={mobile} navOpen={open} onMenuClick={() => setOpenedPath(pathname)} />
        <main className="page-content" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
