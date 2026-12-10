import useDialogAccessibility from "../hooks/useDialogAccessibility";
import apiError from "../utils/apiError";
import { useState } from "react";

import {
  updateAlertStatus,
} from "../../services/alertService";

import type {
  AlertStatus,
} from "../../services/alertService";

interface Props {
  alertId: number;
  message: string;
  status: AlertStatus;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AlertStatusDialog({
  alertId,
  message,
  status,
  onClose,
  onSuccess,
}: Props) {
  const [note, setNote] = useState("");

  const [saving, setSaving] = useState(false);

  const dialogRef = useDialogAccessibility(true, onClose, !saving);
  const [error, setError] = useState("");

  const action =
    status === "Acknowledged"
      ? "Acknowledge"
      : "Resolve";

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();

    if (!note.trim()) {
      setError("Please enter a note.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await updateAlertStatus(alertId, {
        status,
        note: note.trim(),
      });

      onSuccess();
    } catch (err) {
      setError(apiError(err, "Unable to update the alert."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="alert-dialog-overlay"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <section
        className="alert-dialog"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="alert-dialog-title">
          {action} alert
        </h2>

        <p>{message}</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="alert-note">
            {action === "Resolve"
              ? "Resolution note"
              : "Acknowledgement note"}
          </label>

          <textarea
            id="alert-note"
            value={note}
            onChange={(e) =>
              setNote(e.target.value)
            }
            placeholder="Describe the action taken..."
            rows={4}
            maxLength={1000}
            required
            data-autofocus
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "alert-note-error" : undefined}
            disabled={saving}
          />

          {error && (
            <p
              className="alert-dialog-error"
              id="alert-note-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="alert-dialog-actions">
            <button
              type="button"
              className="alert-action-secondary"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="alert-action-primary"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : `${action} alert`}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
