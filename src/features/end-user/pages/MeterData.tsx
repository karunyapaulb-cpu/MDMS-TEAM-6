import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import DataTable from "../../../shared/components/DataTable";
import ChartCard from "../../../shared/components/ChartCard";
import Input from "../../../shared/components/Input";
import Skeleton from "../../../shared/components/Skeleton";
import ReadingUsageTrend from "../../../shared/components/ReadingUsageTrend";
import type { UsageGrouping } from "../../../shared/components/ReadingUsageTrend";

import useApi from "../../../shared/hooks/useApi";
import useAuth from "../../auth/hooks/useAuth";

import { getUserReadingSeries, getUserReadings } from "../services/userService";

export default function MeterData() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const userId = user?.id;

  const DATE = new Date().toISOString().split("T")[0];

  const [grouping, setGrouping] = useState<UsageGrouping>("Week");
  const [from, setFrom] = useState("2026-11-17");
  const [to, setTo] = useState(DATE);
  const [page, setPage] = useState(1);

  const loadTrendReadings = useCallback(
    () => userId == null ? Promise.resolve({ data: [] }) : getUserReadingSeries(userId, from, to),
    [userId, from, to],
  );

  // Fetch meter readings
  const readings = useApi(
    useCallback(() => {
      if (userId == null) {
        return Promise.reject(new Error("User not authenticated."));
      }

      return getUserReadings(userId, from, to, page);
    }, [userId, from, to, page]),
  );

  if (!user) return <Skeleton />;

  const chartGrouping = grouping === "Hour" && from !== to ? "Day" : grouping;

  return (
    <>
      <PageHeader
        title="Meter data"
        subtitle="Detailed electricity consumption analysis"
      />

      <div className="filter-bar">
        <Input
          label="From date"
          type="date"
          value={from}
          max={to}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
        />

        <Input
          label="To date"
          type="date"
          value={to}
          min={from}
          max={DATE}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
        />

        <label className="form-field">
          <span>{t("Group chart by")}</span>
          <select value={chartGrouping} onChange={(e) => setGrouping(e.target.value as UsageGrouping)}>
            <option value="Hour" disabled={from !== to}>{t("Hour")}</option>
            <option value="Day">{t("Day")}</option>
            <option value="Week">{t("Week")}</option>
            <option value="Month">{t("Month")}</option>
          </select>
        </label>
      </div>

      <div className="workspace-panels workspace-panels--wide-table">
        <ChartCard title="Energy usage trend">
          <ReadingUsageTrend from={from} to={to} grouping={chartGrouping} loadReadings={loadTrendReadings} />
        </ChartCard>
        <section>
          {readings.error && <p>{readings.error}</p>}

          <DataTable
            title="Meter readings"
            rows={readings.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={readings.loading}
            page={page}
            total={readings.data?.total ?? 0}
            onPageChange={setPage}
            columns={[
              {
                header: "Date",
                render: (r) => new Date(r.date).toLocaleString("en-IN"),
              },
              {
                header: "Meter",
                render: (r) => r.meterNumber,
              },
              {
                header: "Reading",
                render: (r) => r.value,
              },
              {
                header: "Difference (kWh)",
                render: (r) => r.units,
              },
              {
                header: "Notes",
                render: (r) => r.notes,
              },
            ]}
          />
        </section>
      </div>
    </>
  );
}
