import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export default function SessionExpired() {
  const { t } = useTranslation();

  return (
    <main className="session-expired-page">
      <section className="session-expired-card" aria-labelledby="session-expired-title">
        <div className="session-expired-icon" aria-hidden="true">
          <Clock size={32} />
        </div>

        <h1 id="session-expired-title">{t("Session expired")}</h1>
        <p>{t("Your session expired or you were inactive for too long.")}</p>
        <p>{t("Please sign in again to continue using MDMS.")}</p>

        <Link to="/login" replace className="session-login-button">
          {t("Back to login")}
        </Link>
      </section>
    </main>
  );
}
