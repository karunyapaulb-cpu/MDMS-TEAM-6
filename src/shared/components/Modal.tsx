import useDialogAccessibility from "../hooks/useDialogAccessibility";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  canClose?: boolean;
}

export default function Modal({ open, title, onClose, children, canClose = true }: Props) {
  const { t } = useTranslation();
  const dialogRef = useDialogAccessibility(open, onClose, canClose);
  if (!open) return null;

  return (
    <div className="modal-overlay">
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={t(title)}
      >
        <div className="page-header">
          <h2>{t(title)}</h2>
          <button type="button" disabled={!canClose} onClick={onClose}>{t("Close")}</button>
        </div>
        {children}
      </section>
    </div>
  );
}
