import { useTranslation } from "react-i18next";
import type { SelectHTMLAttributes } from "react";

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
}

export default function Select({ label, options, error, ...props }: Props) {
  const { t } = useTranslation();
  return (
    <label className="form-field">
      <span>{t(label)}</span>

      <select {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.label)}
          </option>
        ))}
      </select>

      {error && <small className="error">{error}</small>}
    </label>
  );
}
