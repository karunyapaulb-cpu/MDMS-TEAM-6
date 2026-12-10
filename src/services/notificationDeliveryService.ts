import http from "./http";

export interface NotificationDelivery {
  id: number;
  notificationId: number;
  userId: number;
  userName: string;
  zoneId?: number | null;
  type: string;
  message: string;
  channel: string;
  recipient: string;
  status: string;
  sentAt?: string | null;
  errorMessage?: string | null;
  timestamp: string;
}

interface DeliveryQuery {
  channel?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

interface DeliveryResult {
  items: NotificationDelivery[];
  total: number;
  page: number;
  pageSize: number;
}

export function getNotificationDeliveries(
  params: DeliveryQuery = {},
) {
  return http.get<DeliveryResult>(
    "/notification-deliveries",
    { params },
  );
}
