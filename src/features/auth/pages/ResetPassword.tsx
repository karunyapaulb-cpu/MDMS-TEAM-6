import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import axios from "axios";

import { resetPassword, validateResetToken } from "../services/authService";

export default function ResetPassword() {
  const { token } = useParams();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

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
    <div className="auth-page">
      <div className="auth-card">
        {success ? (
          <>
            <h2>Password updated successfully</h2>
            <Link to="/login">Go to login</Link>
          </>
        ) : !token || valid === false ? (
          <>
            <h2>Invalid or expired reset link</h2>

            <Link to="/forgot-password">Request another link</Link>
          </>
        ) : valid === null ? (
          <p>Validating reset link...</p>
        ) : (
          <>
            <h2>Reset Password</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <label>New Password</label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={12}
              />

              <label>Confirm Password</label>

              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />

              {error && <p className="error">{error}</p>}

              <button type="submit" disabled={loading}>
                {loading ? "Updating..." : "Reset Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
