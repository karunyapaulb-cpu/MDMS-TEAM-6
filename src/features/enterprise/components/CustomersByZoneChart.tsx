import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import API from "../../../services/http";
import ChartCard from "../../../shared/components/ChartCard";
import useApi from "../../../shared/hooks/useApi";
import useMediaQuery from "../../../shared/hooks/useMediaQuery";

interface ZoneCount {
  id: number;
  name: string;
  customers: number;
}

const loadCounts = () => API.get<ZoneCount[]>("/analytics/customers-by-zone");

export default function CustomersByZoneChart() {
  const { t } = useTranslation();
  const counts = useApi(loadCounts);
  const compact = useMediaQuery("(max-width: 700px)");

  return (
    <ChartCard title="Customers by zone">
      {counts.loading ? <p role="status">{t("Loading…")}</p>
        : counts.error ? <p role="alert">{t(counts.error)}</p>
        : counts.data?.length ? (
          <div className="zone-customer-chart">
            <div className="zone-customer-plot" style={compact
              ? { height: Math.max(128, counts.data.length * 25 + 24) }
              : { minWidth: counts.data.length * 72 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={counts.data} layout={compact ? "vertical" : "horizontal"} accessibilityLayer
                  margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={compact} horizontal={!compact} strokeDasharray="3 3" />
                  <XAxis type={compact ? "number" : "category"} dataKey={compact ? undefined : "name"}
                    allowDecimals={false} height={24} tick={{ fontSize: 11 }} />
                  <YAxis type={compact ? "category" : "number"} dataKey={compact ? "name" : undefined}
                    allowDecimals={false} width={compact ? 83 : 28} tickCount={4} tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: "var(--surface-hover)" }} />
                  <Bar dataKey="customers" name={t("Customers")} fill="var(--chart-violet)"
                    radius={compact ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={42} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : <p>{t("No zones found.")}</p>}
    </ChartCard>
  );
}
