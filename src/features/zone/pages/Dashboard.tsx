import { useCallback, useState } from "react";
import { Activity, Bell, Gauge, Zap } from "lucide-react";
import { Link } from "react-router-dom";

import PageHeader from "../../../shared/components/PageHeader";
import StatCard from "../../../shared/components/StatCard";
import ChartCard from "../../../shared/components/ChartCard";

import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";
import Skeleton from "../../../shared/components/Skeleton";
import useAuth from "../../auth/hooks/useAuth";
import type { TimeRange } from "../../../shared/components/TimeRangeToggle";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";

import useApi from "../../../shared/hooks/useApi";

import { getZoneDashboard, getZoneConsumption } from "../services/zoneService";

export default function Dashboard() {
  const { user } = useAuth();

  const zoneId = user!.zoneId!;

  const [range, setRange] = useState<TimeRange>("Week");

  const summary = useApi(useCallback(() => getZoneDashboard(zoneId), [zoneId]));

  const chart = useApi(
    useCallback(() => getZoneConsumption(range, zoneId), [range, zoneId]),
  );

  if (summary.loading) return <Skeleton />;
  if (summary.error) return <p>{summary.error}</p>;
  if (!summary.data) return null;

  const data = summary.data;

  return (
    <>
      <PageHeader title="Zone dashboard" subtitle={`Zone: ${data.zone}`} />

      <div className="stats-grid">
        <StatCard label="Active meters" value={data.activeMeters} icon={<Gauge size={16} aria-hidden="true" />} />

        <StatCard
          label="Average usage"
          value={`${data.averageUsage} kWh`}
          hint={`${data.usageChange}% change from previous period`}
          icon={<Activity size={16} aria-hidden="true" />}
        />

        <StatCard label="Pending alerts" value={data.pendingAlerts} icon={<Bell size={16} aria-hidden="true" />} />
      </div>

      <ChartCard
        title="Zone consumption"
        icon={<Zap size={17} aria-hidden="true" />}
        actions={
          <TimeRangeToggle
            value={range}
            onChange={setRange}
            options={["Week", "Month"]}
          />
        }
      >
        {chart.loading ? (
          <Skeleton />
        ) : chart.error ? (
          <p>{chart.error}</p>
        ) : (
          <CalculatedUsageChart range={range} zoneId={user?.zoneId ?? undefined} />
        )}
      </ChartCard>

      <div className="quick-actions">
        <Link to="/zone/meters?add=true">Add meter</Link>
        <Link to="/zone/reports">Generate report</Link>
      </div>
    </>
  );
}
