import { useTranslation } from "react-i18next";

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export default function Toggle({ label, checked, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <label className="toggle-row">
      <span>{t(label)}</span>

      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
