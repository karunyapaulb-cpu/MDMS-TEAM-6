import { useTranslation } from "react-i18next";
interface Props {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, total, pageSize, onChange }: Props) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="pagination">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {t("Previous")}
      </button>

      <span>
        Page {page} of {pages}
      </span>

      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>
        {t("Next")}
      </button>
    </div>
  );
}
