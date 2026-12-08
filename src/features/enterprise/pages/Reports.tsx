import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import ChartCard from "../../../shared/components/ChartCard";
import UsageChart from "../../../shared/components/UsageChart";
import Select from "../../../shared/components/Select";
import DataTable from "../../../shared/components/DataTable";
import Skeleton from "../../../shared/components/Skeleton";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";

import type { TimeRange } from "../../../shared/components/TimeRangeToggle";

import useApi from "../../../shared/hooks/useApi";

import { getZoneComparison } from "../services/enterpriseService";

export default function Reports() {
  // Period for zone comparison

  const [period, setPeriod] = useState("Month");

  // Period for calculated consumption chart

  const [range, setRange] = useState<TimeRange>("Month");

  // Fetch zone comparison data

  const { data, loading, error } = useApi(
    useCallback(() => getZoneComparison(period), [period]),
  );

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Analyse electricity consumption across all zones"
      />

      <div className="workspace-panels">
        <ChartCard
          title="Overall consumption trend"
          actions={<TimeRangeToggle value={range} onChange={setRange} />}
        >
          <CalculatedUsageChart range={range} />
        </ChartCard>

        <ChartCard
          title="Zone consumption comparison"
          actions={
            <Select
              label="Comparison period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              options={[
                { value: "Week", label: "Week" },
                { value: "Month", label: "Month" },
                { value: "Year", label: "Year" },
              ]}
            />
          }
        >
          {loading ? (
            <Skeleton />
          ) : error ? (
            <p role="alert">{error}</p>
          ) : (
            <UsageChart
              data={data ?? []}
              type="bar"
              compare
              currentLabel="Total consumption (kWh)"
              previousLabel="Average per meter (kWh)"
            />
          )}
        </ChartCard>
      </div>

      {error && <p role="alert">{error}</p>}

      <DataTable
        title="Zone consumption summary"
        rows={data ?? []}
        rowKey={(r) => r.label}
        loading={loading}
        columns={[
          {
            header: "Zone",
            render: (r) => r.label,
            sortValue: (r) => r.label,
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
      />
    </>
  );
}
