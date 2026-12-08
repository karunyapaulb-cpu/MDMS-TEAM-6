import { useTranslation } from "react-i18next";
import { useCallback, useId } from "react";

import {
  ResponsiveContainer,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import useApi from "../hooks/useApi";
import Skeleton from "./Skeleton";

import { getCalculatedConsumption } from "../../services/mdmsService";

interface Props {
  range: string;
  zoneId?: number;
  userId?: number;
  meterId?: number;
  endDate?: string;
}

export default function CalculatedUsageChart({
  range,
  zoneId,
  userId,
  meterId,
  endDate,
}: Props) {
  const { t } = useTranslation();
  const fillId = useId();
  // Fetch calculated consumption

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
      [range, zoneId, userId, meterId, endDate],
    ),
  );

  // Loading state

  if (usage.loading) {
    return <Skeleton />;
  }

  // Error handling

  if (usage.error) {
    return <p role="alert">{usage.error}</p>;
  }

  // Empty state

  if (!usage.data?.length) {
    return <p>No consumption data available.</p>;
  }

  // Render consumption chart

  return (
    <div className="workspace-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={usage.data}>
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--dashboard-chart-blue)" stopOpacity={0.44} />
              <stop offset="100%" stopColor="var(--dashboard-chart-violet)" stopOpacity={0.07} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" height={25} minTickGap={12} />
          <YAxis width={48} />
          <Tooltip formatter={(value) => `${value} kWh`} />

          <Area
            type="monotone"
            dataKey="value"
            name={t("Consumption")}
            stroke="var(--dashboard-chart-blue)"
            fill={`url(#${fillId})`}
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--surface)", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
