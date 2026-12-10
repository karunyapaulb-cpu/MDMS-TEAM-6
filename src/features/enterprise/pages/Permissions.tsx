import {
  useCallback,
  useState,
} from "react";

import { useTranslation } from "react-i18next";
import PageHeader from "../../../shared/components/PageHeader";

import Skeleton from "../../../shared/components/Skeleton";

import useApi from "../../../shared/hooks/useApi";

import {
  getPermissions,
  updatePermission,
} from "../../../services/permissionService";

import type {
  RolePermission,
} from "../../../services/permissionService";

const roles = [
  "Enterprise",
  "ZoneAdmin",
  "Consumer",
];

const permissionLabels: Record<
  string,
  string
> = {
  "meters.manage": "Manage meters",

  "customers.manage": "Manage customers",

  "meters.import": "Import meters",

  "reports.export": "Export reports",

  "alerts.manage": "Manage alerts",

  "bills.generate": "Generate bills",

  "payments.make": "Make payments",
};

export default function Permissions() {
  const { t } = useTranslation();
  const {
    data,
    loading,
    error,
    refetch,
    refreshing,
  } = useApi(
    useCallback(
      async () => ({ data: await getPermissions() }),
      [],
    ),
  );

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [saveError, setSaveError] =
    useState("");

  async function togglePermission(
    permission: RolePermission,
  ) {
    setSaving(true);
    setMessage("");
    setSaveError("");

    try {
      await updatePermission({
        ...permission,
        allowed: !permission.allowed,
      });

      setMessage(
        "Permission updated successfully.",
      );

      refetch();
    } catch {
      setSaveError(
        "Unable to update permission.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Permissions"
        subtitle="Manage role-based application permissions"
      />

      {loading && !data && <Skeleton />}

      {(error || saveError) && (
        <p className="error" role="alert">
          {saveError ? t(saveError) : error}
        </p>
      )}

      {message && (
        <p role="status">
          {t(message)}
        </p>
      )}

      {data && (
        <div className="permission-table-wrapper">
          <table className="permission-table">
            <thead>
              <tr>
                <th scope="col">
                  {t("Permission")}
                </th>

                {roles.map((role) => (
                  <th
                    key={role}
                    scope="col"
                  >
                    {t(role === "ZoneAdmin" ? "Zone Admin" : role)}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {Object.entries(
                permissionLabels,
              ).map(([key, label]) => (
                <tr key={key}>
                  <th scope="row">
                    {t(label)}
                  </th>

                  {roles.map((role) => {
                    const permission =
                      data.find(
                        (p) =>
                          p.role === role &&
                          p.permission === key,
                      );

                    return (
                      <td key={role}>
                        {permission ? (
                          <input
                            type="checkbox"
                            checked={
                              permission.allowed
                            }
                            disabled={
                              saving ||
                              refreshing
                            }
                            aria-label={
                              t("{{permission}} for {{role}}", {
                                permission: t(label),
                                role: t(role === "ZoneAdmin" ? "Zone Admin" : role),
                              })
                            }
                            onChange={() => {
                              void togglePermission(
                                permission,
                              );
                            }}
                          />
                        ) : (
                          <span
                            title={t("Not supported for this role")}
                          >
                            —
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
