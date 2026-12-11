import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import { useCallback } from "react";

import PageHeader from "../../../shared/components/PageHeader";

import SettingsEditor from "../../../shared/components/SettingsEditor";

import Loader from "../../../shared/components/Loader";

import useApi from "../../../shared/hooks/useApi";

import {
  getZoneSettings,
  saveZoneSettings,
} from "../../../services/mdmsService";

export default function Settings() {
  const { t } = useTranslation();
  const settings = useApi(useCallback(() => getZoneSettings(), []));

  return (
    <section>
      <PageHeader
        title="Zone Settings"
        subtitle="Manage monitoring thresholds and zone preferences"
      />

      {settings.error && <ErrorState message={settings.error} onRetry={settings.refetch} />}

      {!settings.data ? (
        settings.loading ? (
          <Loader />
        ) : null
      ) : (
        <SettingsEditor initialValues={settings.data} save={saveZoneSettings}>
          {(values, update) => (
            <>
              <div className="settings-section">
                <h3>{t("Consumption Thresholds")}</h3>

                <label>{t("High Consumption Threshold (kWh)")}</label>

                <input
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={values.highConsumption}
                  onChange={(e) =>
                    update("highConsumption", Number(e.target.value))
                  }
                />

                <label>{t("Low Consumption Threshold (kWh)")}</label>

                <input
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={values.lowConsumption}
                  onChange={(e) =>
                    update("lowConsumption", Number(e.target.value))
                  }
                />

                <label>{t("Abnormal Reading Frequency")}</label>

                <input
                  type="number"
                  required
                  min={1}
                  value={values.abnormalFrequency}
                  onChange={(e) =>
                    update("abnormalFrequency", Number(e.target.value))
                  }
                />

                <label>{t("Inactive Duration (hours)")}</label>

                <input
                  type="number"
                  required
                  min={1}
                  value={values.inactiveDuration}
                  onChange={(e) =>
                    update("inactiveDuration", Number(e.target.value))
                  }
                />
              </div>

              <div className="settings-section">
                <h3>{t("Notification Settings")}</h3>

                <label className="setting-toggle">
                  {t("Email Notifications")}
                  <input
                    type="checkbox"
                    checked={values.emailEnabled}
                    onChange={(e) => update("emailEnabled", e.target.checked)}
                  />
                </label>

                <label className="setting-toggle">
                  {t("SMS Notifications")}
                  <input
                    type="checkbox"
                    checked={values.smsEnabled}
                    onChange={(e) => update("smsEnabled", e.target.checked)}
                  />
                </label>
              </div>

              <div className="settings-section">
                <h3>{t("Data Management")}</h3>

                <label>{t("Data Retention Period (days)")}</label>

                <input
                  type="number"
                  required
                  min={1}
                  max={3650}
                  value={values.retentionDays}
                  onChange={(e) =>
                    update("retentionDays", Number(e.target.value))
                  }
                />
              </div>
            </>
          )}
        </SettingsEditor>
      )}
    </section>
  );
}
