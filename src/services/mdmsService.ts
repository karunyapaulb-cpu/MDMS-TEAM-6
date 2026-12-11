import API from "./http";

import type {
  Zone,
  User,
  Meter,
  Reading,
  Alert,
  Setting,
  ChartPoint,
  PagedResult,
} from "../shared/types/models";

export interface MeterFilters {
  zoneId?: number;
  userId?: number;
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
sortDirection?: "asc" | "desc";
}

export interface ReadingFilters {
  userId?: number;
  zoneId?: number;
  meterId?: number;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface ConsumptionFilters {
  userId?: number;
  zoneId?: number;
  meterId?: number;
  range?: string;
  endDate?: string;
}

export const getZones = () => API.get<Zone[]>("/zones");

export const getZone = (id: number) => API.get<Zone>(`/zones/${id}`);

export const getUsers = (
  params: {
    zoneId?: number;
    role?: string;
    search?: string;
  } = {},
) => API.get<User[]>("/users", { params });

export const getUser = (id: number) => API.get<User>(`/users/${id}`);

export const getUserWithAssignments = (id: number) =>
  API.get<{
    user: User;
    zone: Pick<Zone, "id" | "name"> | null;
    meters: Pick<Meter, "id" | "meterNumber" | "status">[];
  }>(`/users/${id}`, { params: { includeAssignments: true } });

export const getMeters = (params: MeterFilters = {}) =>
  API.get<PagedResult<Meter>>("/meters", { params });

export const getMeter = (id: number) => API.get<Meter>(`/meters/${id}`);

export const getReadings = (params: ReadingFilters) =>
  API.get<PagedResult<Reading>>("/readings", { params });

export const getConsumption = (params: ConsumptionFilters) =>
  API.get<ChartPoint[]>("/analytics/consumption", {
    params,
  });

export const getAlerts = (
  params: {
    zoneId?: number;
    severity?: string;
    status?: string;
  } = {},
) => API.get<Alert[]>("/alerts", { params });

export const getSettings = (zoneId?: number) =>
  API.get<Setting>("/settings", {
    params: { zoneId },
  });
export interface MeterRequest {
  meterNumber: string;
  userId: number;
  address: string;
  tariffCategory: string;
}

export const createMeter = (
  data: MeterRequest
) =>
  API.post("/meters", data);

export const updateMeter = (
  id: number,
  data: MeterRequest
) =>
  API.put(`/meters/${id}`, data);

export const updateMeterStatus = (
  id: number,
  status: "Active" | "Deactivated"
) =>
  API.patch(`/meters/${id}/status`, {
    status,
  });

export const bulkDeactivateMeters = (
  ids: number[]
) =>
  API.post("/meters/bulk-deactivate", {
    ids,
  });

export interface CustomerRequest {
  name: string;
  email: string;
  phone: string;
}

export const createCustomer = (
  data: CustomerRequest
) =>
  API.post<{ id: number; message?: string }>("/users", data);

export const updateUser = (
  id: number,
  data: CustomerRequest
) =>
  API.put(`/users/${id}`, data);

export const updateUserStatus = (
  id: number,
  status: "Active" | "Deactivated"
) =>
  API.patch(`/users/${id}/status`, {
    status,
  });

export interface UpdateZoneRequest {
  name: string;
  location: string;
  pincode: string;
  description: string;
  latitude: number;
  longitude: number;
}

export interface CreateZoneRequest
  extends UpdateZoneRequest {
  adminName: string;
  adminEmail: string;
  adminPhone: string;
}

export interface ZoneImpact {
  zoneId: number;
  zoneName: string;
  affectedMeters: number;
  affectedUsers: number;
}

export function createZone(
  data: CreateZoneRequest
) {
  return API.post("/zones", data);
}

export function updateZone(
  id: number,
  data: UpdateZoneRequest
) {
  return API.put(`/zones/${id}`, data);
}

export function getZoneImpact(id: number) {
  return API.get<ZoneImpact>(
    `/zones/${id}/impact`
  );
}

export function updateZoneStatus(
  id: number,
  status: "Active" | "Deactivated"
) {
  return API.patch(
    `/zones/${id}/status`,
    { status }
  );
}
export interface ZoneSettingsRequest {
  highConsumption: number;
  lowConsumption: number;
  abnormalFrequency: number;
  inactiveDuration: number;
  emailEnabled: boolean;
  smsEnabled: boolean;
  retentionDays: number;
}

export interface EnterpriseSettingsRequest {
  retentionDays: number;
  autoLogoutMinutes: number;
  auditRetentionDays: number;
  timeZone: string;
  language: string;
  currency: string;
}

export function getZoneSettings() {
  return API.get<ZoneSettingsRequest>(
    "/settings/zone"
  );
}

export function saveZoneSettings(
  data: ZoneSettingsRequest
) {
  return API.put("/settings/zone", data);
}

export function getEnterpriseSettings() {
  return API.get<EnterpriseSettingsRequest>(
    "/settings/enterprise"
  );
}

export function saveEnterpriseSettings(
  data: EnterpriseSettingsRequest
) {
  return API.put("/settings/enterprise", data);
}
export interface CalculatedPoint {
  label: string;
  value: number;
}

export function getCalculatedConsumption(
  params: {
    range: string;
    endDate?: string;
    userId?: number;
    zoneId?: number;
    meterId?: number;
  }
) {
  return API.get<CalculatedPoint[]>(
    "/analytics/calculated-consumption",
    { params }
  );
}
