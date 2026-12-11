import { useTranslation } from "react-i18next";
import { useState } from "react";

import type { FormEvent } from "react";

import { useNavigate } from "react-router-dom";

import useAuth from "../../../features/auth/hooks/useAuth";

import apiError from "../../utils/apiError";

import {
  changePassword,
} from "../../../services/profileService";

export default function ChangePassword() {
  const { t } = useTranslation();

  const { logout } = useAuth();

  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    if (newPassword.length < 12) {

      setError(
        "Password must contain at least 12 characters."
      );

      return;
    }

    if (newPassword !== confirmPassword) {

      setError("Passwords do not match.");

      return;
    }

    setSaving(true);

    try {

      await changePassword({
        currentPassword,
        newPassword,
      });

      await logout();

      navigate("/login", {
        replace: true,
        state: {
          message:
            "Password changed. Please log in again.",
        },
      });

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

      <fieldset disabled={saving}>

        <div className="settings-section">

          <h3>{t("Change Password")}</h3>

          {error && (
            <p role="alert">{t(error)}</p>
          )}

          <label>{t("Current Password")}</label>

          <input
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) =>
              setCurrentPassword(
                e.target.value
              )
            }
          />

          <label>{t("New Password")}</label>

          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={newPassword}
            onChange={(e) =>
              setNewPassword(
                e.target.value
              )
            }
          />

          <label>{t("Confirm New Password")}</label>

          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(
                e.target.value
              )
            }
          />

          <small>
            {t("You will be logged out after changing your password.")}
          </small>

          <button
            type="submit"
            disabled={saving}
          >
            {saving
              ? t("Updating...")
              : t("Change Password")}
          </button>

        </div>

      </fieldset>

    </form>
  );
}
