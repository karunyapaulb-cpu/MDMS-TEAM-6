import { useTranslation } from "react-i18next";
import Modal from "./Modal";

interface Props {
  open: boolean;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ConfirmDialog({
  open,
  message,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  return (
    <Modal open={open} title="Confirm action" onClose={onClose}>
      <p>{t(message)}</p>
      <button type="button" data-autofocus onClick={onClose}>{t("Cancel")}</button>
      <button type="button" onClick={onConfirm}>{t("Confirm")}</button>
    </Modal>
  );
}
