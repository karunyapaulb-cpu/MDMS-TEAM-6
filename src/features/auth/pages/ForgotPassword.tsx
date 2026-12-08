import { useState } from "react";
import { useTranslation } from "react-i18next";
import RecoveryLayout from "../components/RecoveryLayout";

import { forgotPassword } from
  "../services/authService";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendEmail() {
    setLoading(true);
    setError("");

    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      setError("Unable to submit request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <RecoveryLayout>
      <h1>{t(sent ? "Check your email" : "Forgot password")}</h1>
      <p>
        {sent
          ? t("If an account exists for {{email}}, a password reset link has been sent.", { email })
          : t("Enter your registered email address.")}
      </p>

      <form className="portal-form" onSubmit={(event) => {
        event.preventDefault();
        void sendEmail();
      }}>
        {!sent && (
          <div className="portal-field">
            <label htmlFor="recovery-email">{t("Email")}</label>
            <input
              id="recovery-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
        )}

        {error && <p className="portal-error" role="alert">{t(error)}</p>}
        <button className="portal-submit" type="submit" disabled={loading}>
          {t(loading ? "Sending..." : sent ? "Resend email" : "Send reset link")}
        </button>
      </form>
    </RecoveryLayout>
  );
}
