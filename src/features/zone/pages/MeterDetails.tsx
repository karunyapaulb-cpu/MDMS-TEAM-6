import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";

import PageHeader from "../../../shared/components/PageHeader";
import StatusBadge from "../../../shared/components/StatusBadge";
import ChartCard from "../../../shared/components/ChartCard";
import DataTable from "../../../shared/components/DataTable";
import Skeleton from "../../../shared/components/Skeleton";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";

import type { TimeRange } from "../../../shared/components/TimeRangeToggle";

import useApi from "../../../shared/hooks/useApi";

import { getMeter, getUser, getReadings } from "../../../services/mdmsService";

export default function MeterDetails() {
  const { meterId } = useParams();
  const id = Number(meterId);

  // State

  const [page, setPage] = useState(1);
  const [range, setRange] = useState<TimeRange>("Week");

  // Fetch meter details

  const meter = useApi(
    useCallback(() => {
      if (!Number.isInteger(id) || id <= 0) {
        return Promise.reject(new Error("Invalid meter ID."));
      }

      return getMeter(id);
    }, [id]),
  );

  // Fetch meter owner

  const ownerId = meter.data?.userId;

  const owner = useApi(
    useCallback(
      () => (ownerId ? getUser(ownerId) : Promise.resolve({ data: null })),
      [ownerId],
    ),
  );

  // Fetch meter readings

  const readings = useApi(
    useCallback(() => {
      if (!Number.isInteger(id) || id <= 0) {
        return Promise.reject(new Error("Invalid meter ID."));
      }

      return getReadings({
        meterId: id,
        page,
      });
    }, [id, page]),
  );

  // Loading and error handling

  if (meter.loading) return <Skeleton />;

  if (meter.error) {
    return <p role="alert">{meter.error}</p>;
  }

  if (!meter.data) {
    return <p>Meter not found.</p>;
  }

  const m = meter.data;

  return (
    <>
      <PageHeader
        title={`Meter ${m.meterNumber}`}
        subtitle="Meter information and recent readings"
      />

      {/* Meter information */}

      <div className="details-grid">
        <div>Owner: {owner.data?.name ?? m.userId}</div>

        <div>Address: {m.address}</div>

        <div>
          Status: <StatusBadge status={m.status} />
        </div>

        <div>Installed: {m.installedDate.slice(0, 10)}</div>

        <div>Tariff: {m.tariffCategory}</div>

        <div>Last reading: {m.lastReading} kWh</div>
      </div>

      {/* Calculated consumption chart */}

      <div className="workspace-panels workspace-panels--wide-table">
        <ChartCard
          title="Consumption overview"
          actions={<TimeRangeToggle value={range} onChange={setRange} />}
        >
          <CalculatedUsageChart range={range} meterId={id} />
        </ChartCard>
        <section>
          {readings.error && <p role="alert">{readings.error}</p>}

          <DataTable
            title="Recent readings"
            rows={readings.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={readings.loading}
            page={readings.data?.page ?? page}
            total={readings.data?.total ?? 0}
            onPageChange={setPage}
            columns={[
              {
                header: "Date",
                render: (r) => r.date.replace("T", " "),
              },
              {
                header: "Reading",
                render: (r) => r.value,
              },
              {
                header: "Consumption",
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
