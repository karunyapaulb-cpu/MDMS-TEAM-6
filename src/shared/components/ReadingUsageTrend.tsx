import { useCallback, useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import Skeleton from "./Skeleton";
import useApi from "../hooks/useApi";
import type { Reading } from "../types/models";
import { getLocale } from "../utils/formatters";
import "./reading-usage-trend.css";

export type UsageGrouping = "Hour" | "Day" | "Week" | "Month";

interface Props {
  loadReadings: () => Promise<{ data: Pick<Reading, "date" | "units">[] }>;
  maxDays?: number;
  from: string;
  to: string;
  grouping: UsageGrouping;
  color: string;
}

const dayMs = 86_400_000;
const hourMs = 3_600_000;

function monthStart(timestamp: number) {
  const date = new Date(timestamp);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function nextMonth(timestamp: number) {
  const date = new Date(timestamp);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

export default function ReadingUsageTrend({ loadReadings, maxDays, from, to, grouping, color }: Props) {
  const { t, i18n } = useTranslation();
  const locale = getLocale(i18n.language);
  const { shortDate, fullDate, monthDate, units, axisUnits } = useMemo(() => ({
    shortDate: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }),
    fullDate: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
    monthDate: new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }),
    units: new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }),
    axisUnits: new Intl.NumberFormat(locale, { notation: "compact", maximumSignificantDigits: 3 }),
  }), [locale]);
  const fillId = useId();
  const start = Date.parse(from);
  const end = Date.parse(to) + dayMs;
  const validDates = Number.isFinite(start) && Number.isFinite(end) && end > start;
  const supportedRange = validDates && (maxDays === undefined || end - start <= maxDays * dayMs);
  const report = useApi(
    useCallback(
      () => supportedRange
        ? loadReadings()
        : Promise.resolve({ data: [] }),
      [supportedRange, loadReadings],
    ),
  );

  const buckets = useMemo(() => {
    if (!supportedRange || report.loading || !report.data?.length) return [];

    const interval = grouping === "Hour" ? hourMs : grouping === "Week" ? 7 * dayMs : dayMs;
    const first = grouping === "Month" ? monthStart(start) : start;
    const byStart = new Map<number, { start: number; label: string; detail: string; value: number | null }>();

    for (let time = first; time < end; ) {
      const next = grouping === "Month" ? nextMonth(time) : time + interval;
      const firstDay = Math.max(time, start);
      const lastDay = Math.min(next, end) - dayMs;
      const label = grouping === "Hour"
        ? new Date(time).toISOString().slice(11, 16)
        : grouping === "Month" ? monthDate.format(time) : shortDate.format(time);
      const detail = grouping === "Hour"
        ? `${fullDate.format(time)}, ${label}`
        : firstDay === lastDay
          ? fullDate.format(firstDay)
          : `${shortDate.format(firstDay)} – ${fullDate.format(lastDay)}`;

      byStart.set(time, { start: time, label, detail, value: null });
      time = next;
    }

    for (const row of report.data) {
      // Match the report's calendar dates and hours without a browser timezone conversion.
      const day = Date.parse(row.date.slice(0, 10));
      const timestamp = grouping === "Hour" ? day + Number(row.date.slice(11, 13)) * hourMs : day;
      const key = grouping === "Month"
        ? monthStart(timestamp)
        : start + Math.floor((timestamp - start) / interval) * interval;
      const bucket = byStart.get(key);
      if (bucket) bucket.value = (bucket.value ?? 0) + row.units;
    }

    return [...byStart.values()];
  }, [supportedRange, report.loading, report.data, grouping, start, end, shortDate, fullDate, monthDate]);

  if (!validDates) return <p>{t("Select a valid date range to view the trend.")}</p>;
  if (!supportedRange) return <p>{t("Select a shorter date range to view the trend.")}</p>;
  if (report.loading) return <Skeleton />;
  if (report.error) return <p role="alert">{t("Unable to load the usage trend. Try a shorter date range.")}</p>;
  if (!report.data?.length) return <p>{t("No readings match the selected filters.")}</p>;

  const total = buckets.reduce((sum, point) => sum + (point.value ?? 0), 0);
  const peak = buckets.reduce<typeof buckets[number] | undefined>((highest, point) =>
    point.value !== null && (highest?.value == null || point.value > highest.value)
      ? point
      : highest,
  undefined);
  const labels = new Map(buckets.map((point) => [point.start, point]));

  return (
    <>
      <dl className="reading-usage-summary">
        <div><dt>{t("Total usage")}</dt><dd>{units.format(total)} kWh</dd></div>
        <div><dt>{t("Peak period")}</dt><dd>{units.format(peak?.value ?? 0)} kWh</dd></div>
        <div><dt>{t("Readings")}</dt><dd>{report.data.length.toLocaleString(locale)}</dd></div>
      </dl>

      <div className="workspace-chart reading-usage-chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={buckets} margin={{ top: 6, right: 8 }}>
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} />
                <stop offset="100%" stopColor={color} stopOpacity={0.68} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="start" height={25} minTickGap={14} tickFormatter={(value: number) => labels.get(value)?.label ?? ""} />
            <YAxis width={54} tickFormatter={(value: number) => axisUnits.format(value)} />
            <Tooltip
              filterNull={false}
              cursor={{ fill: "var(--surface-hover)" }}
              labelFormatter={(value) => labels.get(Number(value))?.detail ?? ""}
              formatter={(value) => typeof value === "number" ? `${units.format(value)} kWh` : t("No readings")}
            />
            <Bar dataKey="value" name={t("Consumption")} fill={`url(#${fillId})`} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="reading-usage-note">
        {t("Consumption in kWh. Hover or focus a period to see its usage.")}
        {peak && <> {t("Peak period")}: {peak.detail}.</>}
      </p>
    </>
  );
}
