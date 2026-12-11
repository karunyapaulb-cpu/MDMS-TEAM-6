import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { emailHint, emailPattern, phoneHint, phonePattern } from "../../../shared/constants/contactValidation";
import useApi from "../../../shared/hooks/useApi";

import type {
  CreateZoneRequest,
} from "../../../services/mdmsService";

interface Props {
  form: CreateZoneRequest;

  onChange: (
    value: CreateZoneRequest
  ) => void;

  onSubmit: (value: CreateZoneRequest) => void;

  editing: boolean;

  saving: boolean;

  error: string;
}

async function loadPinCoordinates() {
  const response = await fetch(import.meta.env.BASE_URL + "india-pin-coordinates.json");
  if (!response.ok) throw new Error("Unable to load the PIN code directory.");
  const data: Record<string, [latitude: number, longitude: number] | undefined> = await response.json();
  return { data };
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
  const directory = useApi(loadPinCoordinates);
  const pincode = form.pincode;
  const validPincode = /^[1-9][0-9]{5}$/.test(pincode);
  const [originalPincode] = useState(() =>
    editing && (form.latitude !== 0 || form.longitude !== 0) ? pincode : null,
  );
  const match = validPincode ? directory.data?.[pincode] : undefined;
  const coordinates = originalPincode === pincode
    ? form
    : match && { latitude: match[0], longitude: match[1] };

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    if (coordinates) onSubmit({
      ...form,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    });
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

        <h3>{t("Zone Details")}</h3>

        <label>{t("Zone Name")}</label>

        <input
          required
          maxLength={100}
          value={form.name}
          onChange={(e) =>
            updateField("name", e.target.value)
          }
        />

        <label>{t("Location")}</label>

        <input
          required
          maxLength={200}
          value={form.location}
          onChange={(e) =>
            updateField("location", e.target.value)
          }
        />

        <label htmlFor="zone-pincode">{t("PIN code")}</label>

        <input
          required
          id="zone-pincode"
          inputMode="numeric"
          pattern="[1-9][0-9]{5}"
          aria-describedby="zone-coordinate-status"
          maxLength={6}
          value={form.pincode}
          onChange={(e) =>
            updateField("pincode", e.target.value)
          }
        />

        <div id="zone-coordinate-status" role="status">
          {coordinates ? (
            <small>{t("Coordinates")}: {coordinates.latitude.toFixed(5)}, {coordinates.longitude.toFixed(5)}</small>
          ) : validPincode && (
            <small>{directory.loading
              ? t("Loading PIN code directory…")
              : directory.error
                ? t("Could not load the PIN code directory.")
                : t("No coordinates found for this PIN code.")}</small>
          )}
        </div>
        {validPincode && directory.error && !coordinates && (
          <button type="button" onClick={directory.refetch}>{t("Retry lookup")}</button>
        )}

        <label>{t("Description")}</label>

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

        {!editing && (
          <>
            <h3>{t("Zone Administrator")}</h3>

            <label>{t("Admin Name")}</label>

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

            <label htmlFor="zone-admin-email">{t("Admin Email")}</label>

            <input
              required
              id="zone-admin-email"
              type="email"
              autoComplete="email"
              pattern={emailPattern}
              title={t(emailHint)}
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

            <label htmlFor="zone-admin-phone">{t("Admin Phone")}</label>

            <input
              required
              id="zone-admin-phone"
              type="tel"
              autoComplete="tel"
              pattern={phonePattern}
              title={t(phoneHint)}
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
              {t("The administrator will receive an email with a link to set their password.")}
            </p>
          </>
        )}

        {error && <p id="zone-form-error" className="record-form-error" role="alert">{t(error)}</p>}

        <button
          type="submit"
          disabled={saving || !coordinates}
        >
          {saving
            ? t("Saving...")
            : editing
              ? t("Update Zone")
              : t("Create Zone")}
        </button>

      </fieldset>
    </form>
  );
}
