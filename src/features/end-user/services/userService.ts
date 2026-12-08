import API from "../../../services/http";

import {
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

export async function getUserReadingSeries(userId: number, from: string, to: string) {
  const pageSize = 100;
  const filters = { userId, from, to, pageSize };
  const { data: firstPage } = await getReadings({ ...filters, page: 1 });
  const readings = [...firstPage.items];
  const pageCount = Math.ceil(firstPage.total / pageSize);

  for (let page = 2; page <= pageCount; page += 1) {
    const { data } = await getReadings({ ...filters, page });
    readings.push(...data.items);
  }

  return { data: readings };
}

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
