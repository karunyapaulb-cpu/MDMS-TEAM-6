import { useTranslation } from "react-i18next";
import { useState } from "react";

import type {
  FormEvent,
  ReactNode,
} from "react";

import apiError from "../utils/apiError";

interface Props<T> {
  initialValues: T;

  save: (
    values: T
  ) => Promise<unknown>;

  children: (
    values: T,
    update: <K extends keyof T>(
      key: K,
      value: T[K]
    ) => void
  ) => ReactNode;
}

export default function SettingsEditor<T>({
  initialValues,
  save,
  children,
}: Props<T>) {
  const { t } = useTranslation();

  const [values, setValues] =
    useState<T>(initialValues);

const [savedValues, setSavedValues] =
  useState<T>(initialValues);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  function update<K extends keyof T>(
    key: K,
    value: T[K]
  ) {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await save(values);
      setSavedValues(values);
      setMessage(
        "Settings saved successfully."
      );

    } catch (err) {

      setError(apiError(err));

    } finally {

      setSaving(false);
    }
  }

  return (
    <form
      className="settings-form"
      onSubmit={handleSubmit}
    >

      {message && (
        <p role="status">{t(message)}</p>
      )}

      {error && (
        <p role="alert">{t(error)}</p>
      )}

      <fieldset disabled={saving}>

        {children(values, update)}

        <div className="settings-actions">

          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setValues(savedValues);
              setError("");
              setMessage("");
            }}
          >
            {t("Reset")}
          </button>

          <button
            type="submit"
            disabled={saving}
          >
            {saving
              ? t("Saving...")
              : t("Save Settings")}
          </button>

        </div>

      </fieldset>
    </form>
  );
}