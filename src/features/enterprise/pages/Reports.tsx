import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import ChartCard from "../../../shared/components/ChartCard";
import UsageChart from "../../../shared/components/UsageChart";
import Select from "../../../shared/components/Select";
import DataTable from "../../../shared/components/DataTable";
import Skeleton from "../../../shared/components/Skeleton";

import BillGeneration from "../components/BillGeneration";

import useApi from "../../../shared/hooks/useApi";
import usePolling from "../../../shared/hooks/usePolling";

import { getZoneComparison } from "../services/enterpriseService";

export default function Reports() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState("Month");

  const { data, loading, error, refetch, refreshing } = useApi(
    useCallback(() => getZoneComparison(period), [period]),
  );

  // Automatically refresh zone consumption every 10 seconds.
  usePolling(refetch, POLLING_INTERVAL.LIVE, !refreshing);

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Compare electricity consumption between zones"
        actions={
          <Select
            label="Period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            options={[
              { value: "Week", label: "Week" },
              { value: "Month", label: "Month" },
              { value: "Year", label: "Year" },
            ]}
          />
        }
      />

      <ChartCard title="Monthly bill generation">
        <BillGeneration />
      </ChartCard>

      <ChartCard title="Zone consumption comparison">
        <div className="live-chart-header">
          <span className="live-indicator">
            <span className="live-dot" />
            {t("Live updates")}
          </span>
        </div>

        {error && data && <ErrorState message={error} onRetry={refetch} stale />}
        {loading ? (
          <Skeleton />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : (
          <UsageChart
            data={data ?? []}
            type="bar"
            compare
            color="var(--chart-indigo)"
            currentLabel="Total consumption (kWh)"
            previousLabel="Average per meter (kWh)"
          />
        )}
      </ChartCard>

      {data && <DataTable
        rows={data ?? []}
        rowKey={(r) => r.label}
        loading={loading}
        columns={[
          {
            header: "Zone",
            render: (r) => r.label,
          },
          {
            header: "Total consumption",
            render: (r) => `${r.current} kWh`,
            sortValue: (r) => r.current,
          },
          {
            header: "Average per meter",
            render: (r) => `${r.previous} kWh`,
            sortValue: (r) => r.previous,
          },
        ]}
      />}
    </>
  );
}
