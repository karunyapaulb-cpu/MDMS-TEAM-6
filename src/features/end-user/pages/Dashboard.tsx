import ErrorState from "../../../shared/components/ErrorState";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import useFormatters from "../../../shared/hooks/useFormatters";
import { useCallback, useState } from "react";
import { Activity, ChartSpline, CircleCheck, Receipt, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import StatCard from "../../../shared/components/StatCard";
import ChartCard from "../../../shared/components/ChartCard";
import Skeleton from "../../../shared/components/Skeleton";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";
import usePolling from "../../../shared/hooks/usePolling";
import type { TimeRange } from "../../../shared/components/TimeRangeToggle";

import useAuth from "../../auth/hooks/useAuth";
import useApi from "../../../shared/hooks/useApi";

import { getUserDashboard } from "../services/userService";

export default function Dashboard() {
  const { money, date, dateTime, calendarDate, number } = useFormatters();
  const { user } = useAuth();

  const userId = user?.id;

  // Consumption chart period

  const [range, setRange] = useState<TimeRange>("Week");

  // Fetch dashboard summary

  const summary = useApi(
    useCallback(() => {
      if (userId == null) {
        return Promise.reject(new Error("User is not authenticated."));
      }

      return getUserDashboard(userId);
    }, [userId]),
  );
  usePolling(
  summary.refetch,
  POLLING_INTERVAL.LIVE,
  !summary.refreshing && !!userId,
);
  // Authentication and loading checks

  if (!user) return <Skeleton />;

  if (summary.loading) return <Skeleton />;

  if (summary.error && !summary.data) return <ErrorState message={summary.error} onRetry={summary.refetch} />;

  if (!summary.data) {
    return <p>No dashboard data.</p>;
  }

  const data = summary.data;

  return (
    <div className="customer-dashboard single-view-dashboard">
      {/* Welcome banner */}

      {summary.error && <ErrorState message={summary.error} onRetry={summary.refetch} stale />}
      <section className="welcome-banner">
        <div>
          <h1>Welcome, {data.name}</h1>

          <p>{date(new Date())}</p>

          <p>Zone: {data.zone}</p>
        </div>

        <div>
          <p>Meter: {data.meterNumber}</p>

          <div className="last-synced">
  <span className="live-indicator">
    <span className="live-dot" />
    Auto-refresh
  </span>

  <small>
    Last synced:{" "}
    {data.lastSynced
      ? dateTime(data.lastSynced)
      : "No readings available"}
  </small>
</div>
        </div>
      </section>

      {/* Dashboard statistics */}

      <div className="stats-grid responsive-stat-grid">
        <StatCard
          label="Current consumption"
          icon={<Activity size={16} aria-hidden="true" />}
          value={`${number(data.currentConsumption)} kWh`}
        />

        <StatCard
          label="Latest monthly bill"
          icon={<Receipt size={16} aria-hidden="true" />}
          value={money(data.monthlyBill)}
          hint={`Due: ${data.dueDate ? calendarDate(data.dueDate) : "—"}`}
        />

        <StatCard
          label="Outstanding balance"
          icon={<Wallet size={16} aria-hidden="true" />}
          value={money(data.outstandingBalance)}
        />

        <StatCard
          label="Last payment"
          icon={<CircleCheck size={16} aria-hidden="true" />}
          value={money(data.lastPayment)}
          hint={`Paid on: ${data.paidOn ? date(data.paidOn) : "—"}`}
        />
      </div>

      {/* Calculated consumption chart */}

      <ChartCard
        title="Consumption overview"
        icon={<ChartSpline size={17} aria-hidden="true" />}
        actions={<TimeRangeToggle value={range} onChange={setRange} />}
      >
        <div className="dashboard-chart-body">
          <CalculatedUsageChart range={range} userId={user.id} color="var(--chart-rose)" height="100%" />
        </div>
      </ChartCard>

      {/* Quick actions */}

      <nav className="quick-actions" aria-label="Quick actions">
        <Link to="/user/bills?status=Pending">Pay bill</Link>

        <Link to="/user/bills">View bill history</Link>

        <Link to="/user/meter-data">View detailed usage</Link>

        <Link to="/user/alerts">Manage notifications</Link>
      </nav>
    </div>
  );
}
