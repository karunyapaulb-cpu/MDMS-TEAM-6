import { useMemo } from "react";

import usePolicy from "./usePolicy";

import {
  formatCurrency,
  formatCalendarDate,
  formatDate,
  formatDateTime,
  formatNumber,
} from "../utils/formatters";

export default function useFormatters() {
  const { policy } = usePolicy();

  return useMemo(
    () => ({
      money: (value: number) =>
        formatCurrency(value, policy),

      date: (value: string | Date) =>
        formatDate(value, policy),

      calendarDate: (value: string) => formatCalendarDate(value, policy),
      month: (value: string) => formatCalendarDate(value, policy, true),

      dateTime: (value: string | Date) =>
        formatDateTime(value, policy),

      number: (
        value: number,
        decimals = 2,
      ) =>
        formatNumber(
          value,
          policy,
          decimals,
        ),
    }),
    [policy],
  );
}
