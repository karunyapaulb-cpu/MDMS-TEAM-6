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
  return (
    <PortalLayout
      landing
      intro={
        <>
          <span className="portal-eyebrow">Smart metering platform for utilities</span>
          <h1>Every meter<br />reading, accounted for.</h1>
          <p>Collect, validate and analyse meter data in one secure platform, so utilities can bill with confidence and customers can see exactly what they use.</p>
          <ul className="portal-badges">
            <li><Activity size={14} aria-hidden="true" /> Live monitoring</li>
            <li><ShieldCheck size={14} aria-hidden="true" /> Validated data</li>
            <li><ChartNoAxesCombined size={14} aria-hidden="true" /> Billing-ready analytics</li>
          </ul>
        </>
      }
    >
      <div className="portal-content">
        <h2>Who is signing in?</h2>
        <p>Select your role to continue to sign in.</p>
        <nav className="portal-options" aria-label="Sign-in options">
          {portals.map(({ id, title, description, Icon }) => (
            <Link key={id} className={`portal-option portal-option--${id}`} to={`/login?portal=${id}`}>
              <span className="portal-option-icon"><Icon size={24} aria-hidden="true" /></span>
              <span>
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
              <span className="portal-option-arrow"><ArrowRight size={16} aria-hidden="true" /></span>
            </Link>
          ))}
        </nav>
        <p className="portal-help">Need help signing in? <Link to="/forgot-password">Reset your password</Link></p>
      </div>
    </PortalLayout>
  );
}
