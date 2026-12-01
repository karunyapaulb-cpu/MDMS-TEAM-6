import API from "../../../services/http";

import {
  getConsumption,
  getMeters,
  getUsers,
  getSettings,
  getReadings,
} from "../../../services/mdmsService";

import type { ZoneDashboardData } from "../../../shared/types/models";

export const getZoneDashboard = (zoneId: number) =>
  API.get<ZoneDashboardData>("/analytics/zone-dashboard", {
    params: { zoneId },
  });

export const getZoneConsumption = (
  range: string,
  zoneId: number,
  meterId?: number,
  endDate?: string,
) =>
  getConsumption({
    zoneId,
    range,
    meterId,
    endDate,
  });

export const getZoneMeters = (zoneId: number) =>
  getMeters({
    zoneId,
    pageSize: 100,
  });

export const getZoneCustomers = (zoneId: number, search: string) =>
  getUsers({
    zoneId,
    role: "Consumer",
    search,
  });

export const getZoneSettings = (zoneId: number) => getSettings(zoneId);

export const getZoneReadings = (
  zoneId: number,
  from: string,
  to: string,
  page: number,
  meterId?: number,
) =>
  getReadings({
    zoneId,
    from,
    to,
    page,
    meterId,
  });
