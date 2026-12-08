import { useCallback, useState } from "react";
import { ArrowRight, Bell, ChartNoAxesColumnIncreasing, Gauge, Layers, Map, TriangleAlert, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import PageHeader from "../../../shared/components/PageHeader";
import ChartCard from "../../../shared/components/ChartCard";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";
import UsageChart from "../../../shared/components/UsageChart";
import StatusBadge from "../../../shared/components/StatusBadge";
import Skeleton from "../../../shared/components/Skeleton";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";
import ZoneMap from "../components/ZoneMap";
import type { TimeRange } from "../../../shared/components/TimeRangeToggle";
import useApi from "../../../shared/hooks/useApi";
import { getEnterpriseDashboard, getZoneComparison } from "../services/enterpriseService";
import "./dashboard.css";

export default function Dashboard() {
  const { t } = useTranslation();
  const [range, setRange] = useState<TimeRange>("Month");
  const summary = useApi(useCallback(() => getEnterpriseDashboard(), []));
  const chart = useApi(useCallback(() => getZoneComparison("Month"), []));

  if (summary.loading) return <Skeleton />;
  if (summary.error) return <p role="alert">{summary.error}</p>;
  if (!summary.data) return <p>No dashboard data.</p>;

  const data = summary.data;
  const metrics = [
    { label: "Total zones", value: data.totalZones, Icon: Layers, tone: "zones" },
    { label: "Total meters", value: data.totalMeters, Icon: Gauge, tone: "meters" },
    { label: "Critical alerts", value: data.criticalAlerts, Icon: TriangleAlert, tone: "alerts" },
  ];

  return (
    <div className="enterprise-dashboard">
      <PageHeader
        title="Enterprise dashboard"
        subtitle="Monitor all electricity distribution zones"
      />

      <div className="enterprise-metrics">
        {metrics.map(({ label, value, Icon, tone }) => (
          <div key={tone} className={`enterprise-metric enterprise-metric--${tone}`}>
            <span className="enterprise-metric-icon"><Icon size={18} aria-hidden="true" /></span>
            <div><p>{t(label)}</p><strong>{value}</strong></div>
          </div>
        ))}
      </div>

      <div className="workspace-panels enterprise-panels">
        <ChartCard
          title="Consumption overview"
          icon={<Zap aria-hidden="true" />}
          actions={<TimeRangeToggle value={range} onChange={setRange} />}
        >
          <CalculatedUsageChart range={range} />
        </ChartCard>

        <ChartCard
          title="Average consumption per zone (kWh)"
          icon={<ChartNoAxesColumnIncreasing aria-hidden="true" />}
        >
          {chart.loading ? (
            <Skeleton />
          ) : chart.error ? (
            <p role="alert">{chart.error}</p>
          ) : (
            <UsageChart
              type="bar"
              currentLabel="Average consumption per meter"
              data={(chart.data ?? []).map((item) => ({
                ...item,
                current: item.previous,
              }))}
            />
          )}
        </ChartCard>

        <ChartCard title="Zone distribution map" icon={<Map aria-hidden="true" />}>
          <ZoneMap />
        </ChartCard>

        <ChartCard
          title="Recent critical alerts"
          icon={<Bell aria-hidden="true" />}
          actions={<Link to="/enterprise/alerts">{t("View all")} <ArrowRight size={14} aria-hidden="true" /></Link>}
        >
          {data.recentAlerts.length === 0 ? (
            <p>{t("No recent critical alerts.")}</p>
          ) : (
            <ul className="enterprise-alerts" tabIndex={0} aria-label="Recent critical alerts">
              {data.recentAlerts.map((alert) => (
                <li key={alert.id}>
                  <span className="enterprise-alert-icon"><TriangleAlert size={16} aria-hidden="true" /></span>
                  <div>
                    <strong>{t(alert.message)}</strong>
                    <p>{t("Meter ID")}: {alert.meterId}</p>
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
