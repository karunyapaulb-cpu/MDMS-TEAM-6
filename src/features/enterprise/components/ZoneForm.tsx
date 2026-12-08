import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";

import type {
  CreateZoneRequest,
} from "../../../services/mdmsService";

interface Props {
  form: CreateZoneRequest;

  onChange: (
    value: CreateZoneRequest
  ) => void;

  onSubmit: () => void;

  editing: boolean;

  saving: boolean;

  error: string;
}

export default function ZoneForm({
  form,
  onChange,
  onSubmit,
  editing,
  saving,
  error,
}: Props) {
  const { t } = useTranslation();
  const duplicateEmail = /email.*already exists/i.test(error);

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    onSubmit();
  }

  function updateField<
    K extends keyof CreateZoneRequest
  >(
    key: K,
    value: CreateZoneRequest[K]
  ) {
    onChange({
      ...form,
      [key]: value,
    });
  }

  return (
    <form
      className="zone-form"
      onSubmit={handleSubmit}
    >
      <fieldset disabled={saving}>

        <h3>Zone Details</h3>

        <label>Zone Name</label>

        <input
          required
          maxLength={100}
          value={form.name}
          onChange={(e) =>
            updateField("name", e.target.value)
          }
        />

        <label>Location</label>

        <input
          required
          maxLength={200}
          value={form.location}
          onChange={(e) =>
            updateField("location", e.target.value)
          }
        />

        <label>Pincode</label>

        <input
          required
          pattern="[0-9]{6}"
          maxLength={6}
          value={form.pincode}
          onChange={(e) =>
            updateField("pincode", e.target.value)
          }
        />

        <label>Description</label>

        <textarea
          maxLength={500}
          value={form.description}
          onChange={(e) =>
            updateField(
              "description",
              e.target.value
            )
          }
        />

        <label>Latitude</label>

        <input
          type="number"
          required
          min={-90}
          max={90}
          step="any"
          value={form.latitude}
          onChange={(e) =>
            updateField(
              "latitude",
              Number(e.target.value)
            )
          }
        />

        <label>Longitude</label>

        <input
          type="number"
          required
          min={-180}
          max={180}
          step="any"
          value={form.longitude}
          onChange={(e) =>
            updateField(
              "longitude",
              Number(e.target.value)
            )
          }
        />

        {!editing && (
          <>
            <h3>Zone Administrator</h3>

            <label>Admin Name</label>

            <input
              required
              maxLength={100}
              value={form.adminName}
              onChange={(e) =>
                updateField(
                  "adminName",
                  e.target.value
                )
              }
            />

            <label>Admin Email</label>

            <input
              required
              type="email"
              maxLength={254}
              value={form.adminEmail}
              aria-invalid={duplicateEmail}
              aria-describedby={duplicateEmail ? "zone-form-error" : undefined}
              onChange={(e) =>
                updateField(
                  "adminEmail",
                  e.target.value
                )
              }
            />

            <label>Admin Phone</label>

            <input
              required
              type="tel"
              maxLength={20}
              value={form.adminPhone}
              onChange={(e) =>
                updateField(
                  "adminPhone",
                  e.target.value
                )
              }
            />

            <p>
              Login credentials will be generated
              automatically and sent to the
              administrator's email.
            </p>
          </>
        )}

        {error && <p id="zone-form-error" className="record-form-error" role="alert">{t(error)}</p>}

        <button
          type="submit"
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : editing
              ? "Update Zone"
              : "Create Zone"}
        </button>

      </fieldset>
    </form>
  );
}
