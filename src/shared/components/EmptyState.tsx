import { useTranslation } from "react-i18next";
export default function EmptyState({
  message = "No records found",
}: {
  message?: string;
}) {
  const { t } = useTranslation();
  return <div className="empty-state">{t(message)}</div>;
}
