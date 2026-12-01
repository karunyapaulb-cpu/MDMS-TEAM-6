import API from "../../../services/http";

import {
  getConsumption,
  getReadings,
} from "../../../services/mdmsService";

import type {
  UserDashboardData,
  Notification,
} from "../../../shared/types/models";

export const getUserDashboard = (userId: number) =>
  API.get<UserDashboardData>("/analytics/user-dashboard", {
    params: { userId },
  });

export const getUserConsumption = (
  range: string,
  userId: number,
  endDate?: string
) =>
  getConsumption({
    userId,
    range,
    endDate,
  });

export const getUserReadings = (
  userId: number,
  from: string,
  to: string,
  page: number
) =>
  getReadings({
    userId,
    from,
    to,
    page,
    pageSize: 10,
  });

export const getNotifications = (
  userId: number,
  unreadOnly: boolean
) =>
  API.get<Notification[]>("/notifications", {
    params: {
      userId,
      unreadOnly,
    },
  });