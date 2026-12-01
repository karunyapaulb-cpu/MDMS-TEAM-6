import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import DataTable from "../../../shared/components/DataTable";
import ChartCard from "../../../shared/components/ChartCard";
import UsageChart from "../../../shared/components/UsageChart";
import Input from "../../../shared/components/Input";
import Skeleton from "../../../shared/components/Skeleton";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";

import type { TimeRange } from "../../../shared/components/TimeRangeToggle";

import useApi from "../../../shared/hooks/useApi";
import useAuth from "../../auth/hooks/useAuth";

import {
  getUserConsumption,
  getUserReadings,
} from "../services/userService";

export default function MeterData() {
  const { user } = useAuth();
  const userId = user?.id;

  const DATE = new Date().toISOString().split("T")[0];

  const [range, setRange] = useState<TimeRange>("Week");
  const [from, setFrom] = useState("2026-11-17");
  const [to, setTo] = useState(DATE);
  const [page, setPage] = useState(1);

  // Fetch consumption data
  const chart = useApi(
    useCallback(() => {
      if (userId == null) {
        return Promise.reject(
          new Error("User not authenticated.")
        );
      }

      return getUserConsumption(range, userId, to);
    }, [userId, range, to])
  );

  // Fetch meter readings
  const readings = useApi(
    useCallback(() => {
      if (userId == null) {
        return Promise.reject(
          new Error("User not authenticated.")
        );
      }

      return getUserReadings(userId, from, to, page);
    }, [userId, from, to, page])
  );

  if (!user) return <Skeleton />;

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
      </div>

      <ChartCard
        title="Current vs previous consumption"
        actions={
          <TimeRangeToggle
            value={range}
            onChange={setRange}
            options={["Day", "Week", "Month", "Year"]}
          />
        }
      >
        {chart.loading ? (
          <Skeleton />
        ) : chart.error ? (
          <p>{chart.error}</p>
        ) : (
          <UsageChart data={chart.data ?? []} compare />
        )}
      </ChartCard>

      <h3>Meter readings</h3>

      {readings.error && <p>{readings.error}</p>}

      <DataTable
        rows={readings.data?.items ?? []}
        rowKey={(r) => r.id}
        loading={readings.loading}
        page={page}
        total={readings.data?.total ?? 0}
        onPageChange={setPage}
        columns={[
          {
            header: "Date",
            render: (r) =>
              new Date(r.date).toLocaleString("en-IN"),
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
    </>
  );
}