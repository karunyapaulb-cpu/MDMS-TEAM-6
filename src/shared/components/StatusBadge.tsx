import { useTranslation } from "react-i18next";

export default function StatusBadge({
  status,
}: {
  status: string;
}) {
  const { t } = useTranslation();

  return (
    <span className={`badge ${status.toLowerCase()}`}>
      {t(status)}
    </span>
  );
}