import ErrorState from "../../../shared/components/ErrorState";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import { useCallback, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  ChartNoAxesColumnIncreasing,
  Gauge,
  Layers,
  Map,
  TriangleAlert,
  ChartSpline,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import usePolling from "../../../shared/hooks/usePolling";
import ChartCard from "../../../shared/components/ChartCard";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";
import UsageChart from "../../../shared/components/UsageChart";
import StatusBadge from "../../../shared/components/StatusBadge";
import Skeleton from "../../../shared/components/Skeleton";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";
import ZoneMap from "../components/ZoneMap";
import type { TimeRange } from "../../../shared/components/TimeRangeToggle";
import useApi from "../../../shared/hooks/useApi";
import {
  getEnterpriseDashboard,
  getZoneComparison,
} from "../services/enterpriseService";
import "./dashboard.css";
import BillingSummary from "../components/BillingSummary";

export default function Dashboard() {
  const { t } = useTranslation();
  const [range, setRange] = useState<TimeRange>("Month");
  const summary = useApi(useCallback(() => getEnterpriseDashboard(), []));
  const chart = useApi(useCallback(() => getZoneComparison("Month"), []));
  usePolling(
  summary.refetch,
  POLLING_INTERVAL.LIVE,
  !summary.refreshing,
);

usePolling(
  chart.refetch,
  POLLING_INTERVAL.LIVE,
  !chart.refreshing,
);
  const averages = useMemo(() => (chart.data ?? []).map((item) => ({
    ...item,
    current: item.previous,
  })), [chart.data]);

  if (summary.loading) return <Skeleton />;
  if (summary.error && !summary.data) return <ErrorState message={summary.error} onRetry={summary.refetch} />;
  if (!summary.data) return <p>{t("No dashboard data.")}</p>;

  const data = summary.data;
  const metrics = [
    {
      label: "Total zones",
      value: data.totalZones,
      Icon: Layers,
      tone: "zones",
    },
    {
      label: "Total meters",
      value: data.totalMeters,
      Icon: Gauge,
      tone: "meters",
    },
    {
      label: "Critical alerts",
      value: data.criticalAlerts,
      Icon: TriangleAlert,
      tone: "alerts",
    },
  ];

  return (
    <div className="enterprise-dashboard">
      <h1 className="sr-only">{t("Enterprise dashboard")}</h1>

      {summary.error && <ErrorState message={summary.error} onRetry={summary.refetch} stale />}
      <div className="enterprise-metrics responsive-stat-grid">
        {metrics.map(({ label, value, Icon, tone }) => (
          <div
            key={tone}
            className={`enterprise-metric enterprise-metric--${tone}`}
          >
            <span className="enterprise-metric-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <p>{t(label)}</p>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>
      <BillingSummary />
      <div className="workspace-panels enterprise-panels">
        <ChartCard
          title="Consumption overview"
          icon={<ChartSpline aria-hidden="true" />}
          actions={<TimeRangeToggle value={range} onChange={setRange} />}
        >
          <div className="dashboard-chart-body">
            <CalculatedUsageChart range={range} height="100%" />
          </div>
        </ChartCard>

        <ChartCard
          title="Average consumption per zone (kWh)"
          icon={<ChartNoAxesColumnIncreasing aria-hidden="true" />}
        >
          <div className="dashboard-chart-body">
            {chart.error && chart.data && <ErrorState message={chart.error} onRetry={chart.refetch} stale />}
            {chart.loading ? (
              <Skeleton />
            ) : chart.error && !chart.data ? (
              <ErrorState message={chart.error} onRetry={chart.refetch} />
            ) : (
              <UsageChart
                type="bar"
                currentLabel="Average consumption per meter"
                data={averages}
              />
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Zone distribution map"
          icon={<Map aria-hidden="true" />}
        >
          <ZoneMap />
        </ChartCard>

        <ChartCard
          title="Recent critical alerts"
          icon={<Bell aria-hidden="true" />}
          actions={
            <Link to="/enterprise/alerts">
              {t("View all")} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          {data.recentAlerts.length === 0 ? (
            <p>{t("No recent critical alerts.")}</p>
          ) : (
            <ul
              className="enterprise-alerts"
              aria-label={t("Recent critical alerts")}
            >
              {data.recentAlerts.slice(0, 3).map((alert) => (
                <li key={alert.id}>
                  <span className="enterprise-alert-icon">
                    <TriangleAlert size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <strong title={t(alert.message)}>{t(alert.message)}</strong>
                    <p>
                      {t("Meter ID")}: {alert.meterId}
                    </p>
                  </div>
                  <StatusBadge status={alert.severity} />
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
