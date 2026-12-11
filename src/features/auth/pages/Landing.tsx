import { useTranslation } from "react-i18next";
import { Activity, ArrowRight, ChartNoAxesCombined, House, ShieldCheck, ShieldUser } from "lucide-react";
import { Link } from "react-router-dom";
import PortalLayout from "../components/PortalLayout";

const portals = [
  {
    id: "customer",
    title: "Customer",
    description: "View your meter usage, bills and alerts.",
    Icon: House,
  },
  {
    id: "admin",
    title: "Admin",
    description: "Manage meters and data across your utility or enterprise.",
    Icon: ShieldUser,
  },
];

export default function Landing() {
  const { t } = useTranslation();
  return (
    <PortalLayout
      landing
      intro={
        <>
          <span className="portal-eyebrow">{t("Smart metering platform for utilities")}</span>
          <h1>{t("Every meter")}<br />{t("reading, accounted for.")}</h1>
          <p>{t("Collect, validate and analyse meter data in one secure platform, so utilities can bill with confidence and customers can see exactly what they use.")}</p>
          <ul className="portal-badges">
            <li><Activity size={14} aria-hidden="true" /> {t("Monitoring")}</li>
            <li><ShieldCheck size={14} aria-hidden="true" /> {t("Validated data")}</li>
            <li><ChartNoAxesCombined size={14} aria-hidden="true" /> {t("Billing-ready analytics")}</li>
          </ul>
        </>
      }
    >
      <div className="portal-content">
        <h2>{t("Who is signing in?")}</h2>
        <p>{t("Select your role to continue to sign in.")}</p>
        <nav className="portal-options" aria-label={t("Sign-in options")}>
          {portals.map(({ id, title, description, Icon }) => (
            <Link key={id} className={`portal-option portal-option--${id}`} to={`/login?portal=${id}`}>
              <span className="portal-option-icon"><Icon size={24} aria-hidden="true" /></span>
              <span>
                <strong>{t(title)}</strong>
                <small>{t(description)}</small>
              </span>
              <span className="portal-option-arrow"><ArrowRight size={16} aria-hidden="true" /></span>
            </Link>
          ))}
        </nav>
        <p className="portal-help">{t("Need help signing in?")}{" "}<Link to="/forgot-password">{t("Reset your password")}</Link></p>
      </div>
    </PortalLayout>
  );
}
