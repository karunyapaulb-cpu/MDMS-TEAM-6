import API from "./http";

import type { Notification, PagedResult } from "../shared/types/models";

interface InboxResult extends PagedResult<Notification> {
  unreadCount: number;
}

export function getInbox(
  params: {
    status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortDirection?: string;
  } = {},
) {
  return API.get<InboxResult>("/notifications/inbox", { params });
}

export async function markNotificationRead(id: number) {
  await API.patch(`/notifications/${id}/read`);

  window.dispatchEvent(new Event("mdms-notifications-changed"));
}

export async function markAllNotificationsRead() {
  await API.patch("/notifications/read-all");

  window.dispatchEvent(new Event("mdms-notifications-changed"));
}
