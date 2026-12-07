import API from "./http";

import type {
  User,
  Zone,
  Alert,
  AuditLog,
  PagedResult,
} from "../shared/types/models";

export interface TableQuery {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  zoneId?: number;
  role?: string;
  severity?: string;
  user?: string;
  action?: string;
  date?: string;
}

export function getPagedUsers(
  params: TableQuery
) {
  return API.get<PagedResult<User>>(
    "/users/paged",
    { params }
  );
}

export function getPagedZones(
  params: TableQuery
) {
  return API.get<PagedResult<Zone>>(
    "/zones/paged",
    { params }
  );
}

export function getPagedAlerts(
  params: TableQuery
) {
  return API.get<PagedResult<Alert>>(
    "/alerts/paged",
    { params }
  );
}

export function getPagedAuditLogs(
  params: TableQuery
) {
  return API.get<PagedResult<AuditLog>>(
    "/audit-logs/paged",
    { params }
  );
}