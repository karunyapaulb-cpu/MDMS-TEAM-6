import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function Modal({ open, title, onClose, children }: Props) {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div className="modal-overlay">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={t(title)}
      >
        <div className="page-header">
          <h2>{t(title)}</h2>
          <button type="button" onClick={onClose}>{t("Close")}</button>
        </div>
        {children}
      </section>
    </div>
  );
}
