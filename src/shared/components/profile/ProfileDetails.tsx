import { useTranslation } from "react-i18next";
import SettingsEditor from "../SettingsEditor";

import {
  updateProfile,
} from "../../../services/profileService";

import type {
  Profile,
} from "../../../services/profileService";

interface Props {
  profile: Profile;
  onSaved: () => void;
}

export default function ProfileDetails({
  profile,
  onSaved,
}: Props) {
  const { t } = useTranslation();

  return (
    <SettingsEditor
      initialValues={{
        name: profile.name,
        phone: profile.phone,
      }}
      save={async (values) => {

        await updateProfile(values);

        onSaved();
      }}
    >

      {(values, update) => (

        <div className="settings-section">

          <h3>{t("Personal Information")}</h3>

          <label>{t("Full Name")}</label>

          <input
            required
            maxLength={100}
            value={values.name}
            onChange={(e) =>
              update("name", e.target.value)
            }
          />

          <label>{t("Email Address")}</label>

          <input
            type="email"
            value={profile.email}
            readOnly
          />

          <label>{t("Phone Number")}</label>

          <input
            type="tel"
            required
            maxLength={20}
            value={values.phone}
            onChange={(e) =>
              update("phone", e.target.value)
            }
          />

          <label>{t("Role")}</label>

          <input
            value={profile.role}
            readOnly
          />

          <label>{t("Account Status")}</label>

          <input
            value={profile.status}
            readOnly
          />

        </div>

      )}

    </SettingsEditor>
  );
}