import { useTranslation } from "react-i18next";
import SettingsEditor from "../SettingsEditor";

import {
  saveNotificationPreferences,
} from "../../../services/profileService";

import type {
  Profile,
} from "../../../services/profileService";

interface Props {
  profile: Profile;
}

export default function NotificationPreferences({
  profile,
}: Props) {
  const { t } = useTranslation();

  return (
    <SettingsEditor
      initialValues={{
        emailEnabled: profile.emailEnabled,
        smsEnabled: profile.smsEnabled,
      }}
      save={saveNotificationPreferences}
    >

      {(values, update) => (

        <div className="settings-section">

          <h3>{t("Notification Preferences")}</h3>

          <label className="setting-toggle">

            {t("Email Notifications")}

            <input
              type="checkbox"
              checked={values.emailEnabled}
              onChange={(e) =>
                update(
                  "emailEnabled",
                  e.target.checked
                )
              }
            />

          </label>

          <label className="setting-toggle">

            {t("SMS Notifications")}

            <input
              type="checkbox"
              checked={values.smsEnabled}
              onChange={(e) =>
                update(
                  "smsEnabled",
                  e.target.checked
                )
              }
            />

          </label>

        </div>

      )}

    </SettingsEditor>
  );
}