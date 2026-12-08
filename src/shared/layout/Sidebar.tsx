import { NavLink } from "react-router-dom";
import { Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { menuConfig } from "./menuConfig";
import type { Role } from "./menuConfig";

interface Props {
  role: Role;
  open: boolean;
  onClose: () => void;
}

const portalLabels: Record<Role, string> = {
  enterprise: "Enterprise",
  zone: "Zone administration",
  user: "Customer",
};

export default function Sidebar({ role, open, onClose }: Props) {
  const { t } = useTranslation();
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <h2>
        <span className="workspace-brand-mark"><Zap size={21} aria-hidden="true" /></span>
        <span>
          MDMS
          <small>{t("Meter Data Management System")}</small>
        </span>
      </h2>
      <p>{t(portalLabels[role])}</p>

      <nav aria-label={t(portalLabels[role])}>
        {menuConfig[role].map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onClose}
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            <Icon size={16} aria-hidden="true" />
            {t(label)}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
