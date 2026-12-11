import { useTranslation } from "react-i18next";
import { useState } from "react";
import Input from "./Input";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function PasswordInput({
  label,
  value,
  onChange,
  error,
}: Props) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);

  return (
    <div className="password-field">
      <Input
        label={label}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        required
      />

      <button type="button" aria-label={t(show ? "Hide password" : "Show password")}
        aria-pressed={show} onClick={() => setShow((visible) => !visible)}>
        {show ? t("Hide") : t("Show")}
      </button>
    </div>
  );
}
