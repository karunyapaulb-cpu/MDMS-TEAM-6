import { memo, useId } from "react";
import { useTranslation } from "react-i18next";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

import type { ChartPoint } from "../types/models";

interface Props {
  data: ChartPoint[];
  type?: "line" | "bar";
  compare?: boolean;
  currentLabel?: string;
  previousLabel?: string;
  color?: string;
}

function UsageChart({
  data,
  type = "line",
  compare = false,
  currentLabel = "Current consumption",
  previousLabel = "Previous consumption",
  color = "var(--chart-teal)",
}: Props) {
  const { t } = useTranslation();
  const fillId = useId();

  if (!data.length) {
    return <p>{t("No chart data available.")}</p>;
  }

  return (
    <div className="workspace-chart">
      <ResponsiveContainer width="100%" height="100%">
        {type === "bar" ? (
          <BarChart data={data}>
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} />
                <stop offset="100%" stopColor={color} stopOpacity={0.68} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" height={25} minTickGap={12} />
            <YAxis width={48} />
            <Tooltip cursor={{ fill: "var(--surface-hover)" }} />
            {compare && <Legend iconSize={9} />}

            <Bar
              dataKey="current"
              name={t(currentLabel)}
              fill={`url(#${fillId})`}
              legendType="square"
              radius={[4, 4, 0, 0]}
              maxBarSize={42}
            />

            {compare && (
              <Bar dataKey="previous" name={t(previousLabel)} fill="var(--chart-amber)" radius={[4, 4, 0, 0]} maxBarSize={42} />
            )}
          </BarChart>
        ) : (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" height={25} minTickGap={12} />
            <YAxis width={48} />
            <Tooltip />
            <Legend iconSize={9} />

            <Line
              type="monotone"
              dataKey="current"
              name={t(currentLabel)}
              stroke={color}
              strokeWidth={3}
            />

            {compare && (
              <Line
                type="monotone"
                dataKey="previous"
                name={t(previousLabel)}
                stroke="var(--chart-amber)"
                strokeWidth={2}
                strokeDasharray="5 5"
              />
            )}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export default memo(UsageChart);
