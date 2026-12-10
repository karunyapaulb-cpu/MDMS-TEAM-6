import { useEffect, useState } from "react";

import { Link, useParams, useSearchParams } from "react-router-dom";

import axios from "axios";
import { useTranslation } from "react-i18next";
import RecoveryLayout from "../components/RecoveryLayout";

import { resetPassword, validateResetToken } from "../services/authService";

export default function ResetPassword() {
  const { t } = useTranslation();
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const isSetup = searchParams.get("setup") === "1";
  const submitLabel = isSetup ? "Set password" : "Reset password";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [valid, setValid] = useState<boolean | null>(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    if (token) {
      validateResetToken(token)
        .then(() => {
          if (active) setValid(true);
        })
        .catch(() => {
          if (active) setValid(false);
        });
    }

    return () => {
      active = false;
    };
  }, [token]);

  async function submit() {
    setError("");

    if (password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    if (!token) return;

    setLoading(true);

    try {
      await resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Password reset failed."
          : "Password reset failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <RecoveryLayout>
      {success ? (
        <h1 role="status">{t(isSetup ? "Password set successfully" : "Password updated successfully")}</h1>
      ) : !token || valid === false ? (
        <>
          <h1>{t(isSetup ? "Invalid or expired setup link" : "Invalid or expired reset link")}</h1>
          <p><Link to="/forgot-password">{t("Request another link")}</Link></p>
        </>
      ) : valid === null ? (
        <p role="status">{t("Validating reset link...")}</p>
      ) : (
        <>
          <h1>{t(isSetup ? "Set your password" : "Reset password")}</h1>
          <p id="reset-password-hint">{t("Use at least 12 characters.")}</p>
          <form className="portal-form" onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}>
            <div className="portal-field">
              <label htmlFor="reset-password">{t("New password")}</label>
              <div className="portal-password">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  aria-describedby="reset-password-hint"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={12}
                />
                <button
                  type="button"
                  aria-controls="reset-password"
                  aria-label={t(showPassword ? "Hide password" : "Show password")}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {t(showPassword ? "Hide" : "Show")}
                </button>
              </div>
            </div>
            <div className="portal-field">
              <label htmlFor="reset-confirm">{t("Confirm password")}</label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
                minLength={12}
              />
            </div>

            {error && <p className="portal-error" role="alert">{t(error)}</p>}

            <button className="portal-submit" type="submit" disabled={loading}>
              {t(loading ? "Updating..." : submitLabel)}
            </button>
          </form>
        </>
      )}
    </RecoveryLayout>
  );
}
