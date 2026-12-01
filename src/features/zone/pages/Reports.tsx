import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import ChartCard from "../../../shared/components/ChartCard";
import UsageChart from "../../../shared/components/UsageChart";
import DataTable from "../../../shared/components/DataTable";
import Input from "../../../shared/components/Input";
import Select from "../../../shared/components/Select";
import Toast from "../../../shared/components/Toast";
import Skeleton from "../../../shared/components/Skeleton";

import useApi from "../../../shared/hooks/useApi";
import useAuth from "../../auth/hooks/useAuth";

import {
  getZoneMeters,
  getZoneConsumption,
  getZoneReadings,
} from "../services/zoneService";

export default function Reports() {
  const { user } = useAuth();
  const zoneId = user?.zoneId;

  const date = new Date().toISOString().split("T")[0];

  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState(date);
  const [meter, setMeter] = useState("");
  const [range, setRange] = useState("Month");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");

  // Fetch zone meters
  const meters = useApi(
    useCallback(() => {
      if (zoneId == null) {
        return Promise.reject(
          new Error("No zone assigned to this user.")
        );
      }

      return getZoneMeters(zoneId);
    }, [zoneId])
  );

  // Fetch zone consumption
  const chart = useApi(
    useCallback(() => {
      if (zoneId == null) {
        return Promise.reject(
          new Error("No zone assigned to this user.")
        );
      }

      return getZoneConsumption(
        range,
        zoneId,
        Number(meter) || undefined,
        to
      );
    }, [zoneId, range, meter, to])
  );

  // Fetch zone readings
  const readings = useApi(
    useCallback(() => {
      if (zoneId == null) {
        return Promise.reject(
          new Error("No zone assigned to this user.")
        );
      }

      return getZoneReadings(
        zoneId,
        from,
        to,
        page,
        Number(meter) || undefined
      );
    }, [zoneId, from, to, page, meter])
  );

  if (!user) return <Skeleton />;

  if (zoneId == null) {
    return <p>No zone assigned to this user.</p>;
  }

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Analyse electricity usage across your zone"
        actions={
          <button
            onClick={() =>
              setMessage(
                "Report parameters validated. Export comes later."
              )
            }
          >
            Generate report
          </button>
        }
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
          max={date}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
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
            { value: "", label: "All meters" },
            ...(meters.data?.items ?? []).map((m) => ({
              value: String(m.id),
              label: m.meterNumber,
            })),
          ]}
        />

        <Select
          label="Period"
          value={range}
          onChange={(e) => setRange(e.target.value)}
          options={[
            { value: "Day", label: "Day" },
            { value: "Week", label: "Week" },
            { value: "Month", label: "Month" },
            { value: "Year", label: "Year" },
          ]}
        />
      </div>

      {meters.error && <p>{meters.error}</p>}

      <ChartCard title="Energy usage trend">
        {chart.loading ? (
          <Skeleton />
        ) : chart.error ? (
          <p>{chart.error}</p>
        ) : (
          <UsageChart data={chart.data ?? []} compare />
        )}
      </ChartCard>

      <h3>Reading summary</h3>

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
            header: "Meter",
            render: (r) => r.meterNumber,
          },
          {
            header: "Date",
            render: (r) => r.date.slice(0, 10),
          },
          {
            header: "Consumption",
            render: (r) => r.units,
          },
          {
            header: "Reading",
            render: (r) => r.value,
          },
        ]}
      />

      <Toast
        message={message}
        onClose={() => setMessage("")}
      />
    </>
  );
}