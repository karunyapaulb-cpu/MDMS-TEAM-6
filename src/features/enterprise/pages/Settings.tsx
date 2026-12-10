import ErrorState from "../../../shared/components/ErrorState";
import { useCallback } from "react";

import PageHeader from "../../../shared/components/PageHeader";

import SettingsEditor from "../../../shared/components/SettingsEditor";

import Loader from "../../../shared/components/Loader";

import useApi from "../../../shared/hooks/useApi";

import {
  getEnterpriseSettings,
  saveEnterpriseSettings,
} from "../../../services/mdmsService";

export default function Settings() {
  const settings = useApi(useCallback(() => getEnterpriseSettings(), []));

  return (
    <section>
      <PageHeader
        title="Enterprise Settings"
        subtitle="Manage global system policies and preferences"
      />

      {settings.error && <ErrorState message={settings.error} onRetry={settings.refetch} />}

      {!settings.data ? (
        settings.loading ? (
          <Loader />
        ) : null
      ) : (
        <SettingsEditor
          initialValues={settings.data}
          save={async (values) => {
            const response = await saveEnterpriseSettings(values);
            window.dispatchEvent(new Event("mdms-policies-changed"));
            return response;
          }}
        >
          {(values, update) => (
            <>
              <div className="settings-section">
                <h3>System Policies</h3>

                <label>Data Retention Period (days)</label>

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

                <label>Auto Logout Duration (minutes)</label>

                <input
                  type="number"
                  required
                  min={1}
                  max={1440}
                  value={values.autoLogoutMinutes}
                  onChange={(e) =>
                    update("autoLogoutMinutes", Number(e.target.value))
                  }
                />

                <label>Audit Log Retention (days)</label>

                <input
                  type="number"
                  required
                  min={1}
                  max={3650}
                  value={values.auditRetentionDays}
                  onChange={(e) =>
                    update("auditRetentionDays", Number(e.target.value))
                  }
                />
              </div>

              <div className="settings-section">
                <h3>Localization</h3>

                <label>Time Zone</label>

                <select
                  value={values.timeZone}
                  onChange={(e) => update("timeZone", e.target.value)}
                >
                  <option value="Asia/Kolkata">India Standard Time</option>

                  <option value="UTC">UTC</option>

                  <option value="Europe/London">London</option>

                  <option value="America/New_York">New York</option>
                </select>

                <label>Language</label>

                <select
                  value={values.language}
                  onChange={(e) => update("language", e.target.value)}
                >
                  <option>English</option>
                  <option>Kannada</option>
                  <option>Hindi</option>
                </select>

                <label>Currency</label>

                <select
                  value={values.currency}
                  onChange={(e) => update("currency", e.target.value)}
                >
                  <option value="INR">INR</option>

                </select>
              </div>
            </>
          )}
        </SettingsEditor>
      )}
    </section>
  );
}
