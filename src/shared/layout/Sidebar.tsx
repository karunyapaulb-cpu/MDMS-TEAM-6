import type { Ref } from "react";
import { APP_NAME } from "../constants/appConstants";
import { NavLink } from "react-router-dom";
import { Gauge, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { menuConfig } from "./menuConfig";
import type { Role } from "./menuConfig";

interface Props {
  role: Role;
  mobile: boolean;
  open: boolean;
  drawerRef: Ref<HTMLElement>;
  onClose: () => void;
}

const portalLabels: Record<Role, string> = {
  enterprise: "Enterprise",
  zone: "Zone administration",
  user: "Customer",
};

export default function Sidebar({ role, mobile, open, onClose, drawerRef }: Props) {
  const { t } = useTranslation();
  return (
    <aside id="mdms-navigation" ref={drawerRef} className={`sidebar ${open ? "open" : ""}`}
      inert={mobile && !open} role={open ? "dialog" : undefined}
      aria-modal={open || undefined} aria-label={open ? t("Navigation") : undefined}
      tabIndex={open ? -1 : undefined}>
      {mobile && (
        <button className="mobile-sidebar-close" type="button" onClick={onClose}
          data-autofocus aria-label={t("Close navigation")}>
          <X aria-hidden="true" />
        </button>
      )}
      <h2>
        <span className="workspace-brand-mark"><Gauge size={21} aria-hidden="true" /></span>
        <span>
          {APP_NAME}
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
