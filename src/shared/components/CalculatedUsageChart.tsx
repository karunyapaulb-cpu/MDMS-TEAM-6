import { useTranslation } from "react-i18next";
import ErrorState from "./ErrorState";
import EmptyState from "./EmptyState";
import { POLLING_INTERVAL } from "../constants/appConstants";
import { memo, useCallback, useId } from "react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import useApi from "../hooks/useApi";

import usePolling from "../hooks/usePolling";
import { getLocale } from "../utils/formatters";

import Skeleton from "./Skeleton";

import {
  getCalculatedConsumption,
} from "../../services/mdmsService";

interface Props {
  range: string;
  zoneId?: number;
  userId?: number;
  meterId?: number;
  endDate?: string;
  height?: number | `${number}%`;
  color?: string;
}

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function CalculatedUsageChart({
  range,
  zoneId,
  userId,
  meterId,
  endDate,
  height = 300,
  color = "var(--chart-violet)",
}: Props) {
  const { t, i18n } = useTranslation();
  const locale = getLocale(i18n.language);
  const fillId = useId();
  const usage = useApi(
    useCallback(
      () =>
        getCalculatedConsumption({
          range,
          zoneId,
          userId,
          meterId,
          endDate,
        }),
      [
        range,
        zoneId,
        userId,
        meterId,
        endDate,
      ],
    ),
  );

  usePolling(
    usage.refetch,
    POLLING_INTERVAL.LIVE,
    !usage.refreshing,
  );

  if (usage.loading) {
    return <Skeleton />;
  }

  if (usage.error && !usage.data) {
    return <ErrorState message={usage.error} onRetry={usage.refetch} />;
  }

  function formatLabel(label: string) {
    const week = /^Week (\d+)$/.exec(label);
    if (week) return t("Week {{number}}", { number: week[1] });

    const weekday = weekdays.indexOf(label);
    if (weekday >= 0) {
      return new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
        .format(Date.UTC(2024, 0, 7 + weekday));
    }

    const month = months.indexOf(label);
    return month < 0 ? label : new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" })
      .format(Date.UTC(2024, month, 1));
  }

  return (
    <>
      <div className="live-chart-header">
        <span className="live-indicator">
          <span className="live-dot" />
          {t("Auto-refresh")}
        </span>

        {usage.refreshing && (
          <small>{t("Updating...")}</small>
        )}
      </div>

      {usage.error && <ErrorState message={usage.error} onRetry={usage.refetch} stale />}

      {usage.data?.length ? <ResponsiveContainer
        width="100%"
        height={height}
      >
        <AreaChart
          data={usage.data ?? []}
          margin={{ top: 8, right: 12 }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={color} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
          />

          <XAxis dataKey="label" tickFormatter={formatLabel} />

          <YAxis unit=" kWh" width={76} />

          <Tooltip
            labelFormatter={(label) => formatLabel(String(label))}
            formatter={(value) => [
              `${Number(value ?? 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kWh`,
              t("Consumption"),
            ]}
          />

          <Area
            type="monotone"
            dataKey="value"
            name={t("Consumption")}
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#${fillId})`}
            dot={{ r: 3, fill: "var(--surface)" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer> : <EmptyState />}
    </>
  );
}

export default memo(CalculatedUsageChart);
