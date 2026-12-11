import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {  Menu, Moon, Sun } from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import LanguageSelector from "../components/LanguageSelector";
import { useTranslation } from "react-i18next";
import useAuth from "../../features/auth/hooks/useAuth";

export default function Header({ mobile, navOpen, onMenuClick }: {
  mobile: boolean;
  navOpen: boolean;
  onMenuClick: () => void;
}) {
  const { user, logout } = useAuth();
  const { t } = useTranslation();

  const navigate = useNavigate();

  const [theme, setTheme] = useState(
    localStorage.getItem("mdms-theme") || "light",
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("mdms-theme", theme);
  }, [theme]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="header">
      {mobile && (
        <button type="button" className="mobile-menu-button" onClick={onMenuClick}
          aria-label={t("Open navigation")} aria-controls="mdms-navigation" aria-expanded={navOpen}>
          <Menu aria-hidden="true" />
        </button>
      )}

      <strong>{t("Meter Data Management System")}</strong>

      <div className="header-actions">
        <LanguageSelector />
        <NotificationBell />

        <button
          aria-label={t("Switch theme")}
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          {theme === "light" ? <Moon /> : <Sun />}
        </button>

        <details>
          <summary>{user?.name || t("Profile")}</summary>

          <div className="profile-menu">
            <strong>{user?.name}</strong>

            <small>{user?.email}</small>

            <Link to="/profile">{t("Profile & Settings")}</Link>

            <button type="button" onClick={handleLogout}>
              {t("Logout")}
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}
