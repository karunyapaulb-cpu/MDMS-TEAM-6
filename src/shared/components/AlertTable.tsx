import { useTranslation } from "react-i18next";
import useFormatters from "../hooks/useFormatters";
import { useCallback, useState } from "react";

import DataTable from "./DataTable";
import type { Column } from "./DataTable";
import StatusBadge from "./StatusBadge";
import Select from "./Select";
import AlertStatusDialog from "./AlertStatusDialog";

import useApi from "../hooks/useApi";
import usePolling from "../hooks/usePolling";
import useAuth from "../../features/auth/hooks/useAuth";

import { getAlerts, getZones } from "../../services/mdmsService";

import type { Alert } from "../types/models";
import type { AlertStatus } from "../../services/alertService";

export default function AlertTable({
  zoneId,
  enterprise = false,
}: {
  zoneId?: number;
  enterprise?: boolean;
}) {
  const { t } = useTranslation();
  const { dateTime } = useFormatters();
  const { user } = useAuth();

  const canManageAlerts = !enterprise && user?.role === "ZoneAdmin";

  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [selectedZone, setSelectedZone] = useState("");

  // ALERT STATUS DIALOG

  const [selectedAlert, setSelectedAlert] = useState<{
    id: number;
    message: string;
    status: AlertStatus;
  } | null>(null);

  // FETCH ALERTS

  const request = useCallback(
    () =>
      getAlerts({
        zoneId: enterprise ? Number(selectedZone) || undefined : zoneId,
        severity,
        status,
      }),
    [zoneId, enterprise, selectedZone, severity, status],
  );

  const { data, loading, error, refetch, refreshing } = useApi(request);

  // LIVE ALERT UPDATES

  usePolling(refetch, 10000, !refreshing && selectedAlert === null);

  // FETCH ZONES

  const zones = useApi(useCallback(() => getZones(), []));

  // TABLE COLUMNS

  const columns: Column<Alert>[] = [
    {
      header: "ID",
      render: (a) => a.id,
    },
    {
      header: "Meter",
      render: (a) => a.meterId,
    },
    {
      header: "Rule",
      render: (a) =>
        a.rule ? a.rule.replace(/([a-z])([A-Z])/g, "$1 $2") : "Legacy",
    },
    {
      header: "Message",
      render: (a) => a.message,
    },
    {
      header: "Severity",
      render: (a) => <StatusBadge status={a.severity} />,
    },
    {
      header: "Status",
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      header: "Time",
      render: (a) => dateTime(a.timestamp),
    },
    {
      header: "Resolution note",
      render: (a) => a.resolutionNote || "—",
    },
    {
      header: "Last updated",
      render: (a) =>
        a.changedAt ? dateTime(a.changedAt) : "—",
    },
  ];

  // ENTERPRISE: SHOW ZONE COLUMN

  if (enterprise) {
    columns.splice(1, 0, {
      header: "Zone",
      render: (a) =>
        zones.data?.find((z) => z.id === a.zoneId)?.name ?? a.zoneId,
    });
  }

  // ZONE ADMIN: ALERT MANAGEMENT ACTIONS

  if (canManageAlerts) {
    columns.push({
      header: "Actions",

      render: (a) => {
        if (a.status === "Open") {
          return (
            <button
              type="button"
              className="alert-action-primary"
              onClick={() =>
                setSelectedAlert({
                  id: a.id,
                  message: a.message,
                  status: "Acknowledged",
                })
              }
            >
              {t("Acknowledge")}
            </button>
          );
        }

        if (a.status === "Acknowledged") {
          return (
            <button
              type="button"
              className="alert-action-resolve"
              onClick={() =>
                setSelectedAlert({
                  id: a.id,
                  message: a.message,
                  status: "Resolved",
                })
              }
            >
              {t("Resolve")}
            </button>
          );
        }

        return <span>—</span>;
      },
    });
  }

  return (
    <>
      {/* LIVE UPDATE INDICATOR */}

      <div className="live-chart-header">
        <span className="live-indicator">
          <span className="live-dot" />

          {selectedAlert
            ? t("Live updates paused")
            : refreshing
              ? t("Updating...")
              : t("Live updates")}
        </span>
      </div>

      {/* FILTERS */}

      <div className="filter-bar responsive-toolbar">
        {enterprise && (
          <Select
            label="Zone"
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            options={[
              {
                value: "",
                label: "All zones",
              },
              ...(zones.data ?? []).map((z) => ({
                value: String(z.id),
                label: z.name,
              })),
            ]}
          />
        )}

        <Select
          label="Severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          options={[
            {
              value: "",
              label: "All severities",
            },
            {
              value: "Critical",
              label: "Critical",
            },
            {
              value: "Warning",
              label: "Warning",
            },
          ]}
        />

        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            {
              value: "",
              label: "All statuses",
            },
            {
              value: "Open",
              label: "Open",
            },
            {
              value: "Acknowledged",
              label: "Acknowledged",
            },
            {
              value: "Resolved",
              label: "Resolved",
            },
          ]}
        />
      </div>

      {/* ERROR MESSAGE */}


      {/* ALERT TABLE */}

      <DataTable
        rows={data ?? []}
        columns={columns}
        rowKey={(a) => a.id}
        loading={loading}
        error={error}
        onRetry={refetch}
      />

      {/* ACKNOWLEDGE / RESOLVE DIALOG */}

      {canManageAlerts && selectedAlert && (
        <AlertStatusDialog
          alertId={selectedAlert.id}
          message={selectedAlert.message}
          status={selectedAlert.status}
          onClose={() => setSelectedAlert(null)}
          onSuccess={() => {
            setSelectedAlert(null);
            refetch();
          }}
        />
      )}
    </>
  );
}
