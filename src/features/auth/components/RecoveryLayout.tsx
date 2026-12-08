import type { ReactNode } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PortalLayout from "./PortalLayout";

export default function RecoveryLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <PortalLayout intro={<h2>{t("Meter Data Management System")}</h2>}>
      <div className="portal-content portal-recovery">
        <Link className="portal-recovery-back" to="/login">
          <ArrowLeft size={16} aria-hidden="true" /> {t("Back to sign in")}
        </Link>
        <span className="portal-recovery-icon"><ShieldCheck size={24} aria-hidden="true" /></span>
        {children}
      </div>
    </PortalLayout>
  );
}
