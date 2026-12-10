import http from "./http";

export type AlertStatus =
  | "Acknowledged"
  | "Resolved";

export interface UpdateAlertStatusRequest {
  status: AlertStatus;
  note: string;
}

export function updateAlertStatus(
  id: number,
  request: UpdateAlertStatusRequest,
) {
  return http.patch(
    `/alerts/${id}/status`,
    request,
  );
}