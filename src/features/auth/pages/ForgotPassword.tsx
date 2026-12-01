import { useState } from "react";
import { Link } from "react-router-dom";

import { forgotPassword } from
  "../services/authService";

export default function ForgotPassword() {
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
    <div className="auth-page">
      <div className="auth-card">
        {sent ? (
          <>
            <h2>Check your email</h2>

            <p>
              If an account exists for {email},
              a password reset link has been sent.
            </p>

            <button
              disabled={loading}
              onClick={sendEmail}
            >
              {loading
                ? "Sending..."
                : "Resend email"}
            </button>
          </>
        ) : (
          <>
            <h2>Forgot Password</h2>

            <p>
              Enter your registered email address.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendEmail();
              }}
            >
              <label>Email</label>

              <input
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                required
              />

              <button
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Sending..."
                  : "Send reset link"}
              </button>
            </form>
          </>
        )}

        {error && (
          <p className="error">{error}</p>
        )}

        <Link to="/login">Back to login</Link>
      </div>
    </div>
  );
}