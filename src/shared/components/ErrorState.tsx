import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  stale?: boolean;
}

export default function ErrorState({
  message = "Unable to load the requested information.",
  onRetry,
  retrying = false,
  stale = false,
}: Props) {
  const { t } = useTranslation();
  const retry = onRetry && (
    <button type="button" className={stale ? undefined : "error-retry-button"}
      disabled={retrying} onClick={onRetry}>
      {t(retrying ? "Retrying..." : "Try again")}
    </button>
  );

  if (stale) {
    return (
      <div className="refresh-warning" role="status">
        {t("Unable to refresh. Showing the last available data.")}
        {retry}
      </div>
    );
  }

  return (
    <section className="request-error-state" role="alert">
      <AlertCircle size={28} aria-hidden="true" />
      <h3>{t("Unable to load data")}</h3>
      <p>{t(message)}</p>
      {retry}
    </section>
  );
}
