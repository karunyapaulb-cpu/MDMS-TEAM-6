import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import useFormatters from "../../../shared/hooks/useFormatters";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import { useCallback } from "react";

import API from "../../../services/http";

import useApi from "../../../shared/hooks/useApi";
import usePolling from "../../../shared/hooks/usePolling";

import StatCard from "../../../shared/components/StatCard";

import Skeleton from "../../../shared/components/Skeleton";

interface BillingSummaryData {
  totalBilled: number;
  outstanding: number;
  collected: number;
  overdueCount: number;
}

export default function BillingSummary() {
  const { t } = useTranslation();
  const { money } = useFormatters();
  const summary = useApi(
    useCallback(() => API.get<BillingSummaryData>("/billing/summary"), []),
  );
  usePolling(
  summary.refetch,
  POLLING_INTERVAL.SUMMARY,
  !summary.refreshing,
);

  if (summary.loading) return <Skeleton />;

  if (summary.error && !summary.data) return <ErrorState message={summary.error} onRetry={summary.refetch} />;

  if (!summary.data) return null;

  const data = summary.data;

  return (
    <section>
      <h3>{t("Billing overview")}</h3>

      {summary.error && <ErrorState message={summary.error} onRetry={summary.refetch} stale />}
      <div className="stats-grid responsive-stat-grid">
        <StatCard
          label="Total billed amount"
          value={money(data.totalBilled)}
        />

        <StatCard
          label="Payments collected"
          value={money(data.collected)}
        />

        <StatCard
          label="Outstanding balance"
          value={money(data.outstanding)}
        />

        <StatCard label="Overdue bills" value={data.overdueCount} />
      </div>
    </section>
  );
}
