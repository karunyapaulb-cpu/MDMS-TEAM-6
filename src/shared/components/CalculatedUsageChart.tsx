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

function CalculatedUsageChart({
  range,
  zoneId,
  userId,
  meterId,
  endDate,
  height = 300,
  color = "var(--chart-violet)",
}: Props) {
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

  return (
    <>
      <div className="live-chart-header">
        <span className="live-indicator">
          <span className="live-dot" />
          Auto-refresh
        </span>

        {usage.refreshing && (
          <small>Updating...</small>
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

          <XAxis dataKey="label" />

          <YAxis unit=" kWh" width={76} />

          <Tooltip
            formatter={(value) => [
              `${Number(value ?? 0).toFixed(2)} kWh`,
              "Consumption",
            ]}
          />

          <Area
            type="monotone"
            dataKey="value"
            name="Consumption"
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
