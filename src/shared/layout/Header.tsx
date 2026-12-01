import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, Menu, Moon, Sun } from "lucide-react";

import useAuth from "../../features/auth/hooks/useAuth";

export default function Header({
  onMenuClick,
}: {
  onMenuClick: () => void;
}) {
  const { user, logout } = useAuth();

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
      <button
        onClick={onMenuClick}
        aria-label="Toggle menu"
      >
        <Menu />
      </button>

      <strong>Meter Data Management System</strong>

      <div className="header-actions">
        <span className="notification-bell">
          <Bell size={20} /> 3
        </span>

        <button
          aria-label="Switch theme"
          onClick={() =>
            setTheme(theme === "light" ? "dark" : "light")
          }
        >
          {theme === "light" ? <Moon /> : <Sun />}
        </button>

        <select aria-label="Language">
          <option>English</option>
          <option>Kannada</option>
          <option>Hindi</option>
        </select>

        <details>
          <summary>{user?.name || "Profile"}</summary>

          <div className="profile-menu">
            <strong>{user?.name}</strong>

            <small>{user?.email}</small>

            <Link to="/profile">
              Profile & Settings
            </Link>

            <button
              type="button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}