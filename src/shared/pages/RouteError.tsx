import { useTranslation } from "react-i18next";
import {
  isRouteErrorResponse,
  useRouteError,
  Link,
} from "react-router-dom";

import { AlertTriangle } from "lucide-react";

export default function RouteError() {
  const { t } = useTranslation();
  const error = useRouteError();

  const status = isRouteErrorResponse(error)
    ? error.status
    : 500;

  const title =
    status === 404
      ? "Page not found"
      : status === 403
        ? "Access denied"
        : "Something went wrong";

  const message =
    status === 404
      ? "The requested page could not be found."
      : status === 403
        ? "You do not have permission to access this page."
        : "The page could not be loaded. Please try again.";

  return (
    <main className="error-boundary-page">
      <section
        className="error-boundary-card"
        role="alert"
      >
        <AlertTriangle size={40} />

        <h1>{status}</h1>

        <h2>{t(title)}</h2>

        <p>{t(message)}</p>

        <button
          type="button"
          className="error-retry-button"
          onClick={() =>
            window.location.reload()
          }
        >
          {t("Try again")}
        </button>

        <Link to="/login" replace>
          {t("Return to login")}
        </Link>
      </section>
    </main>
  );
}
