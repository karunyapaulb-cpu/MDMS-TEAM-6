import { useMemo } from "react";
import { useTranslation } from "react-i18next";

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
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language ?? policy.language;

  return useMemo(() => {
    const localizedPolicy = { ...policy, language };
    return {
      money: (value: number) =>
        formatCurrency(value, localizedPolicy),

      date: (value: string | Date) =>
        formatDate(value, localizedPolicy),

      calendarDate: (value: string) => formatCalendarDate(value, localizedPolicy),
      month: (value: string) => formatCalendarDate(value, localizedPolicy, true),

      dateTime: (value: string | Date) =>
        formatDateTime(value, localizedPolicy),

      number: (
        value: number,
        decimals = 2,
      ) =>
        formatNumber(
          value,
          localizedPolicy,
          decimals,
        ),
    };
  }, [policy, language]);
}
