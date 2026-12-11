import { useTranslation } from "react-i18next";
import { useId, type InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export default function Input({ label, error, id, ...props }: Props) {
  const { t } = useTranslation();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const describedBy = [props["aria-describedby"], error && errorId].filter(Boolean).join(" ");
  return (
    <div className="form-field">
      <label htmlFor={inputId}>{t(label)}</label>
      <input {...props} id={inputId} aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={describedBy || undefined} />
      {error && <small id={errorId} className="error" role="alert">{t(error)}</small>}
    </div>
  );
}
