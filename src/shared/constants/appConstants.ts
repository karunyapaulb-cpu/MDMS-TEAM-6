export const APP_NAME = "MDMS";

export const ROLES = {
  ENTERPRISE: "Enterprise",
  ZONE_ADMIN: "ZoneAdmin",
  CONSUMER: "Consumer",
} as const;

export const METER_STATUS = {
  ACTIVE: "Active",
  DEACTIVATED: "Deactivated",
} as const;

export const BILL_STATUS = {
  PENDING: "Pending",
  OVERDUE: "Overdue",
  PAID: "Paid",
} as const;

export const ALERT_STATUS = {
  OPEN: "Open",
  ACKNOWLEDGED: "Acknowledged",
  RESOLVED: "Resolved",
} as const;

export const PAYMENT_STATUS = {
  SUCCESS: "Success",
  FAILED: "Failed",
} as const;

export const PAGE_SIZE = 10;

export const POLLING_INTERVAL = {
  LIVE: 10000,
  TABLE: 15000,
  SUMMARY: 30000,
  POLICY: 60000,
} as const;
