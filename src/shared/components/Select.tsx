import { useTranslation } from "react-i18next";
import { useId, type SelectHTMLAttributes } from "react";

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
}

export default function Select({ label, options, error, id, ...props }: Props) {
  const { t } = useTranslation();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const describedBy = [props["aria-describedby"], error && errorId].filter(Boolean).join(" ");
  return (
    <div className="form-field">
      <label htmlFor={inputId}>{t(label)}</label>

      <select {...props} id={inputId} aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={describedBy || undefined}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.label)}
          </option>
        ))}
      </select>

      {error && <small id={errorId} className="error" role="alert">{t(error)}</small>}
    </div>
  );
}
