import { useTranslation } from "react-i18next";
export default function Skeleton() {
  const { t } = useTranslation();
  return (
    <div role="status">
      <span className="sr-only">{t("Loading content")}</span>
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton" aria-hidden="true" />
    </div>
  );
}
