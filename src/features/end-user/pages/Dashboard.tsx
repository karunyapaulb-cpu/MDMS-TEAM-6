import { useCallback, useState } from "react";
import { Activity, CircleCheck, Receipt, Wallet, Zap } from "lucide-react";
import { Link } from "react-router-dom";

import StatCard from "../../../shared/components/StatCard";
import ChartCard from "../../../shared/components/ChartCard";
import Skeleton from "../../../shared/components/Skeleton";
import TimeRangeToggle from "../../../shared/components/TimeRangeToggle";
import CalculatedUsageChart from "../../../shared/components/CalculatedUsageChart";

import type { TimeRange } from "../../../shared/components/TimeRangeToggle";

import useAuth from "../../auth/hooks/useAuth";
import useApi from "../../../shared/hooks/useApi";

import { getUserDashboard } from "../services/userService";

export default function Dashboard() {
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

  // Authentication and loading checks

  if (!user) return <Skeleton />;

  if (summary.loading) return <Skeleton />;

  if (summary.error) {
    return <p role="alert">{summary.error}</p>;
  }

  if (!summary.data) {
    return <p>No dashboard data.</p>;
  }

  const data = summary.data;

  return (
    <>
      {/* Welcome banner */}

      <section className="welcome-banner">
        <div>
          <h1>Welcome, {data.name}</h1>

          <p>{new Date().toLocaleDateString("en-IN")}</p>

          <p>Zone: {data.zone}</p>
        </div>

        <div>
          <p>Meter: {data.meterNumber}</p>

          <p>
            Last synced:{" "}
            {data.lastSynced
              ? new Date(data.lastSynced).toLocaleString()
              : "Unavailable"}
          </p>
        </div>
      </section>

      {/* Dashboard statistics */}

      <div className="stats-grid">
        <StatCard
          label="Current consumption"
          icon={<Activity size={16} aria-hidden="true" />}
          value={`${data.currentConsumption} kWh`}
        />

        <StatCard
          label="Latest monthly bill"
          icon={<Receipt size={16} aria-hidden="true" />}
          value={`₹${data.monthlyBill.toFixed(2)}`}
          hint={`Due: ${data.dueDate?.slice(0, 10) ?? "-"}`}
        />

        <StatCard
          label="Outstanding balance"
          icon={<Wallet size={16} aria-hidden="true" />}
          value={`₹${data.outstandingBalance.toFixed(2)}`}
        />

        <StatCard
          label="Last payment"
          icon={<CircleCheck size={16} aria-hidden="true" />}
          value={`₹${data.lastPayment.toFixed(2)}`}
          hint={`Paid on: ${data.paidOn?.slice(0, 10) ?? "-"}`}
        />
      </div>

      {/* Calculated consumption chart */}

      <ChartCard
        title="Consumption overview"
        icon={<Zap size={17} aria-hidden="true" />}
        actions={<TimeRangeToggle value={range} onChange={setRange} />}
      >
        <CalculatedUsageChart range={range} userId={user.id} />
      </ChartCard>

      {/* Quick actions */}

      <h3>Quick actions</h3>

      <div className="quick-actions">
        <Link to="/user/bills?status=Pending">Pay bill</Link>

        <Link to="/user/bills">View bill history</Link>

        <Link to="/user/meter-data">View detailed usage</Link>

        <Link to="/user/alerts">Manage notifications</Link>
      </div>
    </>
  );
}
