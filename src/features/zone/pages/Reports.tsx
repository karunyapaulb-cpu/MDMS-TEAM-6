import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import ChartCard from "../../../shared/components/ChartCard";
import DataTable from "../../../shared/components/DataTable";
import Input from "../../../shared/components/Input";
import Select from "../../../shared/components/Select";
import Toast from "../../../shared/components/Toast";
import Skeleton from "../../../shared/components/Skeleton";
import ReadingUsageTrend from "../../../shared/components/ReadingUsageTrend";
import type { UsageGrouping } from "../../../shared/components/ReadingUsageTrend";
import usePolling from "../../../shared/hooks/usePolling";
import {
  exportReadingReport,
  getReadingReport,
} from "../../../services/reportService";

import useApi from "../../../shared/hooks/useApi";
import apiError from "../../../shared/utils/apiError";
import useAuth from "../../auth/hooks/useAuth";

import { getZoneMeters, getZoneReadings } from "../services/zoneService";

export default function Reports() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const zoneId = user?.zoneId;

  const date = new Date().toISOString().split("T")[0];

  // Filter states

  const [from, setFrom] = useState(() => {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      1,
    ),
  ).toISOString().slice(0, 10);
});
  const [to, setTo] = useState(date);
  const [meter, setMeter] = useState("");
  const [grouping, setGrouping] = useState<UsageGrouping>("Week");
  const [page, setPage] = useState(1);
  const loadTrendReadings = useCallback(
    () =>
      getReadingReport(
        from,
        to,
        Number(meter) || undefined,
        zoneId ?? undefined,
      ),
    [from, to, meter, zoneId],
  );

  // Report states

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  // Fetch zone meters

  const meters = useApi(
    useCallback(() => {
      if (zoneId == null) {
        return Promise.reject(new Error("No zone assigned to this user."));
      }

      return getZoneMeters(zoneId);
    }, [zoneId]),
  );

  // Fetch zone readings

  const readings = useApi(
    useCallback(() => {
      if (zoneId == null) {
        return Promise.reject(new Error("No zone assigned to this user."));
      }

      return getZoneReadings(
        zoneId,
        from,
        to,
        page,
        Number(meter) || undefined,
      );
    }, [zoneId, from, to, page, meter]),
  );
  usePolling(readings.refetch, 10000, page === 1 && !readings.refreshing);

  // Generate CSV or PDF report

  async function generateReport(format: "csv" | "pdf") {
    if (exporting || zoneId == null) return;

    setMessage("");
    setError("");

    // Validate selected dates

    if (!from || !to) {
      setError("Please select both dates.");
      return;
    }

    if (from > to) {
      setError("From date cannot be after To date.");
      return;
    }

    if (to > date) {
      setError("To date cannot be in the future.");
      return;
    }

    setExporting(true);

    try {
      await exportReadingReport(
        from,
        to,
        format,
        meter ? Number(meter) : undefined,
      );

      setMessage(`${format.toUpperCase()} report generated successfully.`);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setExporting(false);
    }
  }

  // Authentication and zone checks

  if (!user) return <Skeleton />;

  if (zoneId == null) {
    return <p>{t("No zone assigned to this user.")}</p>;
  }

  const chartGrouping = grouping === "Hour" && from !== to ? "Day" : grouping;

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Analyse electricity usage across your zone"
        actions={
          <>
            <button
              type="button"
              disabled={exporting}
              onClick={() => generateReport("csv")}
            >
              {t("Export CSV Report")}
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={() => generateReport("pdf")}
            >
              {t("Generate PDF Report")}
            </button>
          </>
        }
      />

      {/* Report generation status */}

      {exporting && <p role="status">{t("Generating report...")}</p>}

      {error && <p role="alert">{t(error)}</p>}

      {/* Report filters */}

      <div className="filter-bar">
        <Input
          label="From date"
          type="date"
          value={from}
          max={to}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
            setError("");
          }}
        />

        <Input
          label="To date"
          type="date"
          value={to}
          min={from}
          max={date}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
            setError("");
          }}
        />

        <Select
          label="Meter"
          value={meter}
          onChange={(e) => {
            setMeter(e.target.value);
            setPage(1);
          }}
          options={[
            {
              value: "",
              label: "All meters",
            },

            ...(meters.data?.items ?? []).map((m) => ({
              value: String(m.id),
              label: m.meterNumber,
            })),
          ]}
        />

        <label className="form-field">
          <span>{t("Group chart by")}</span>
          <select
            value={chartGrouping}
            onChange={(e) => setGrouping(e.target.value as UsageGrouping)}
          >
            <option value="Hour" disabled={from !== to}>
              {t("Hour")}
            </option>
            <option value="Day">{t("Day")}</option>
            <option value="Week">{t("Week")}</option>
            <option value="Month">{t("Month")}</option>
          </select>
        </label>
      </div>

      {meters.error && <p role="alert">{meters.error}</p>}

      {/* Consumption chart */}

      <div className="workspace-panels workspace-panels--wide-table">
        <ChartCard title="Energy usage trend">
          <ReadingUsageTrend
            color="var(--chart-violet)"
            grouping={chartGrouping}
            loadReadings={loadTrendReadings}
            maxDays={367}
            from={from}
            to={to}
          />
        </ChartCard>
        <section>

          <DataTable
            title="Reading summary"
            rows={readings.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={readings.loading}
            error={readings.error}
            onRetry={readings.refetch}
            page={page}
            total={readings.data?.total ?? 0}
            onPageChange={setPage}
            columns={[
              {
                header: "Meter",
                render: (r) => r.meterNumber,
              },
              {
                header: "Date",
                render: (r) => r.date.slice(0, 10),
              },
              {
                header: "Consumption (kWh)",
                render: (r) => r.units,
              },
              {
                header: "Reading",
                render: (r) => r.value,
              },
            ]}
          />
        </section>
      </div>

      {/* Success notification */}

      <Toast message={message} onClose={() => setMessage("")} />
    </>
  );
}
