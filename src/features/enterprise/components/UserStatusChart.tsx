import { useTranslation } from "react-i18next";
import { useCallback, useState } from "react";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import API from "../../../services/http";

import useApi from "../../../shared/hooks/useApi";
import ChartCard from "../../../shared/components/ChartCard";

interface UserStatus {
  year: number;
  active: number;
  deactivated: number;
}

export default function UserStatusChart() {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  const [year, setYear] = useState(currentYear);

  const status = useApi(
    useCallback(
      () => API.get<UserStatus>("/analytics/user-status", { params: { year } }),
      [year],
    ),
  );

  const data = [
    {
      name: "Active",
      value: status.data?.active ?? 0,
      color: "#34d399",
    },
    {
      name: "Deactivated",
      value: status.data?.deactivated ?? 0,
      color: "#f87171",
    },
  ];

  const total = data[0].value + data[1].value;
  const yearSelector = (
    <select
      aria-label="User status year"
      value={year}
      onChange={(e) => setYear(Number(e.target.value))}
    >
      {Array.from({ length: 5 }, (_, i) => currentYear - i).map((value) => (
        <option key={value} value={value}>{value}</option>
      ))}
    </select>
  );

  return (
    <ChartCard title="User status distribution" actions={yearSelector}>
      {status.error ? (
        <p role="alert">{status.error}</p>
      ) : (
        <div className="user-status-content">
          <div className="user-status-plot" aria-busy={status.loading}>
            {total > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="68%"
                    outerRadius="91%"
                    startAngle={90}
                    endAngle={-270}
                    stroke="var(--surface)"
                    isAnimationActive={false}
                  >
                    {data.map(({ name, color }) => <Cell key={name} fill={color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="user-status-total">
              <strong>{status.loading ? "–" : total.toLocaleString()}</strong>
              <span>{t("Total users")}</span>
            </div>
          </div>

          <div className="user-status-stats">
            {data.map(({ name, value, color }) => (
              <div key={name} className="user-status-stat">
                <span><i aria-hidden="true" style={{ backgroundColor: color }} />{t(name)}</span>
                <strong>{status.loading ? "–" : value.toLocaleString()}</strong>
                <small>{status.loading ? "Loading…" : `${total ? (value / total * 100).toFixed(1) : "0.0"}% of users`}</small>
              </div>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
