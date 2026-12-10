import type { ReactNode } from "react";
import { Gauge } from "lucide-react";
import { useTranslation } from "react-i18next";
import "./portal.css";

export default function PortalLayout({
  landing = false,
  intro,
  children,
}: {
  landing?: boolean;
  intro: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <main className={landing ? "portal portal--landing" : "portal portal--login"}>
      <section className="portal-intro">
        <div className="portal-rings" aria-hidden="true" />
        <div className="portal-brand">
          <span className="portal-mark"><Gauge size={21} aria-hidden="true" /></span>
          <div>
            <strong>MDMS</strong>
            <small>{t("Meter Data Management System")}</small>
          </div>
        </div>
        <div className="portal-copy">{intro}</div>
        <footer>© {new Date().getFullYear()} MDMS. All rights reserved.</footer>
      </section>
      <section className="portal-panel">{children}</section>
    </main>
  );
}
