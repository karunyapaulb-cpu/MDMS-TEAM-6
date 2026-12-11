import { useTranslation } from "react-i18next";
export default function Loader() {
  const { t } = useTranslation();
  return <div className="loader" role="status">{t("Loading...")}</div>;
}
