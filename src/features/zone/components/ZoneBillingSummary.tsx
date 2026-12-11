import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import useFormatters from "../../../shared/hooks/useFormatters";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import { useCallback } from "react";

import API from "../../../services/http";

import useApi from "../../../shared/hooks/useApi";

import StatCard from "../../../shared/components/StatCard";

import Skeleton from "../../../shared/components/Skeleton";

import usePolling from "../../../shared/hooks/usePolling";

interface ZoneBillingData {
  totalBilled: number;
  outstanding: number;
  collected: number;
  overdueCount: number;
}

export default function ZoneBillingSummary() {
  const { t } = useTranslation();
  const { money } = useFormatters();
  const summary = useApi(
    useCallback(
      () => API.get<ZoneBillingData>("/analytics/zone-billing-summary"),
      [],
    ),
  );
  usePolling(summary.refetch, POLLING_INTERVAL.SUMMARY, !summary.refreshing);

  if (summary.loading) return <Skeleton />;

  if (summary.error && !summary.data) return <ErrorState message={summary.error} onRetry={summary.refetch} />;

  if (!summary.data) return null;

  const data = summary.data;

  return (
    <section>
      <h3>{t("Zone billing overview")}</h3>

      {summary.error && <ErrorState message={summary.error} onRetry={summary.refetch} stale />}
      <div className="stats-grid responsive-stat-grid">
        <StatCard
          label="Total billed"
          value={money(data.totalBilled)}
        />

        <StatCard
          label="Collected payments"
          value={money(data.collected)}
        />

        <StatCard
          label="Outstanding"
          value={money(data.outstanding)}
        />

        <StatCard label="Overdue bills" value={data.overdueCount} />
      </div>
    </section>
  );
}
