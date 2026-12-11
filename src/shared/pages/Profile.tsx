import { useTranslation } from "react-i18next";
import ErrorState from "../components/ErrorState";
import { useCallback, useState } from "react";

import PageHeader from "../components/PageHeader";

import Loader from "../components/Loader";

import ProfileDetails from "../components/profile/ProfileDetails";

import ChangePassword from "../components/profile/ChangePassword";

import NotificationPreferences from "../components/profile/NotificationPreferences";

import useApi from "../hooks/useApi";

import { getProfile } from "../../services/profileService";

type Tab = "details" | "password" | "notifications";

export default function Profile() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("details");

  const profile = useApi(useCallback(() => getProfile(), []));

  return (
    <section>
      <PageHeader
        title="Profile & Settings"
        subtitle="Manage your personal information and security"
      />

      {profile.error && <ErrorState message={profile.error} onRetry={profile.refetch} />}

      <div className="profile-tabs">
        <button
          type="button"
          className={tab === "details" ? "active" : ""}
          onClick={() => setTab("details")}
        >
          {t("Personal Details")}
        </button>

        <button
          type="button"
          className={tab === "password" ? "active" : ""}
          onClick={() => setTab("password")}
        >
          {t("Change Password")}
        </button>

        <button
          type="button"
          className={tab === "notifications" ? "active" : ""}
          onClick={() => {
            profile.refetch();
            setTab("notifications");
          }}
        >
          {t("Notifications")}
        </button>
      </div>

      {!profile.data ? (
        profile.loading ? (
          <Loader />
        ) : null
      ) : (
        <>
          {tab === "details" && (
            <ProfileDetails profile={profile.data} onSaved={profile.refetch} />
          )}

          {tab === "password" && <ChangePassword />}

          {tab === "notifications" && !profile.loading && (
            <NotificationPreferences profile={profile.data} />
          )}
        </>
      )}
    </section>
  );
}
