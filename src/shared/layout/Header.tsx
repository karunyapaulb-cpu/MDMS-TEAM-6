import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {  Menu, Moon, Sun } from "lucide-react";
import NotificationBell from "../components/NotificationBell";
import { useTranslation } from "react-i18next";
import useAuth from "../../features/auth/hooks/useAuth";

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();

  const navigate = useNavigate();

  const [theme, setTheme] = useState(
    localStorage.getItem("mdms-theme") || "light",
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("mdms-theme", theme);
  }, [theme]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="header">
      <button onClick={onMenuClick} aria-label={t("Toggle menu")}>
        <Menu />
      </button>

      <strong>{t("Meter Data Management System")}</strong>

      <div className="header-actions">
        <span className="notification-bell">
          <NotificationBell />
        </span>

        <button
          aria-label={t("Switch theme")}
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          {theme === "light" ? <Moon /> : <Sun />}
        </button>

        <select aria-label={t("Language")} value={i18n.language} onChange={(event) => void i18n.changeLanguage(event.target.value)}>
          <option value="en" lang="en">English</option>
          <option value="kn" lang="kn">ಕನ್ನಡ</option>
          <option value="hi" lang="hi">हिन्दी</option>
        </select>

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
