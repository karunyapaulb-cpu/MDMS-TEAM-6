import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import { useCallback, useState } from "react";
import { Activity, Bell, ChartSpline, Gauge } from "lucide-react";
import { Link } from "react-router-dom";

import PageHeader from "../../../shared/components/PageHeader";
import StatCard from "../../../shared/components/StatCard";
import ChartCard from "../../../shared/components/ChartCard";

import usePolling from "../../../shared/hooks/usePolling";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";
import Skeleton from "../../../shared/components/Skeleton";
import useAuth from "../../auth/hooks/useAuth";
import type { TimeRange } from "../../../shared/components/TimeRangeToggle";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";
import ZoneBillingSummary from "../components/ZoneBillingSummary";
import useApi from "../../../shared/hooks/useApi";

import { getZoneDashboard } from "../services/zoneService";
import "./dashboard.css";

export default function Dashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const zoneId = user!.zoneId!;

  const [range, setRange] = useState<TimeRange>("Week");

  const summary = useApi(useCallback(() => getZoneDashboard(zoneId), [zoneId]));
  usePolling(
  summary.refetch,
  POLLING_INTERVAL.LIVE,
  !summary.refreshing,
);

  if (summary.loading) return <Skeleton />;
  if (summary.error && !summary.data) return <ErrorState message={summary.error} onRetry={summary.refetch} />;
  if (!summary.data) return null;

  const data = summary.data;

  return (
    <div className="zone-dashboard single-view-dashboard">
      <PageHeader title="Zone dashboard" subtitle={t("Zone: {{zone}}", { zone: data.zone })} />

      {summary.error && <ErrorState message={summary.error} onRetry={summary.refetch} stale />}
      <div className="stats-grid responsive-stat-grid">
        <StatCard
          label="Active meters"
          value={data.activeMeters}
          icon={<Gauge size={16} aria-hidden="true" />}
        />

        <StatCard
          label="Average usage"
          value={`${data.averageUsage} kWh`}
          hint={t("{{change}}% change from previous period", { change: data.usageChange })}
          icon={<Activity size={16} aria-hidden="true" />}
        />

        <StatCard
          label="Pending alerts"
          value={data.pendingAlerts}
          icon={<Bell size={16} aria-hidden="true" />}
        />
      </div>
      <ZoneBillingSummary />

      <ChartCard
        title="Zone consumption"
        icon={<ChartSpline size={17} aria-hidden="true" />}
        actions={
          <TimeRangeToggle
            value={range}
            onChange={setRange}
            options={["Week", "Month"]}
          />
        }
      >
        <div className="dashboard-chart-body">
          <CalculatedUsageChart range={range} zoneId={zoneId} color="var(--chart-green)" height="100%" />
        </div>
      </ChartCard>

      <div className="quick-actions">
        <Link to="/zone/meters?add=true">{t("Add meter")}</Link>
        <Link to="/zone/reports">{t("Generate report")}</Link>
      </div>
    </div>
  );
}
