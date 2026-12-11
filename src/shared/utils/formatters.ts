import type {
  EnterprisePolicy,
} from "../../services/policyService";

export function getLocale(
  language: string,
): string {
  switch (language.toLowerCase()) {
    case "hindi":
    case "hi":
      return "hi-IN";

    case "kannada":
    case "kn":
      return "kn-IN";

    case "english":
    case "en":
    default:
      return "en-IN";
  }
}

export function formatCurrency(
  amount: number,
  policy: EnterprisePolicy,
): string {
  return new Intl.NumberFormat(
    getLocale(policy.language),
    {
      style: "currency",
      numberingSystem: "latn",

      currency: policy.currency || "INR",

      minimumFractionDigits: 2,

      maximumFractionDigits: 2,
    },
  ).format(amount);
}

export function formatDate(
  value: string | Date,
  policy: EnterprisePolicy,
): string {
  const date = parseTimestamp(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    getLocale(policy.language),
    {
      day: "2-digit",
      numberingSystem: "latn",

      month: "short",

      year: "numeric",

      timeZone:
        policy.timeZone || "Asia/Kolkata",
    },
  ).format(date);
}

export function formatDateTime(
  value: string | Date,
  policy: EnterprisePolicy,
): string {
  const date = parseTimestamp(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    getLocale(policy.language),
    {
      day: "2-digit",
      numberingSystem: "latn",

      month: "short",

      year: "numeric",

      hour: "2-digit",

      minute: "2-digit",

      timeZone:
        policy.timeZone || "Asia/Kolkata",
    },
  ).format(date);
}

export function formatNumber(
  value: number,
  policy: EnterprisePolicy,
  decimals = 2,
): string {
  return new Intl.NumberFormat(
    getLocale(policy.language),
    {
      numberingSystem: "latn",
      maximumFractionDigits: decimals,
    },
  ).format(value);
}

function parseTimestamp(value: string | Date): Date {
  // SQL Server returns UTC datetime2 values without an offset.
  if (typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)) {
    return new Date(`${value}Z`);
  }

  return new Date(value);
}

export function formatCalendarDate(
  value: string,
  policy: EnterprisePolicy,
  monthOnly = false,
): string {
  const date = new Date(value.slice(0, 10));
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(getLocale(policy.language), {
    timeZone: "UTC",
    numberingSystem: "latn",
    day: monthOnly ? undefined : "2-digit",
    month: monthOnly ? "long" : "short",
    year: "numeric",
  }).format(date);
}
