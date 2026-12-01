import API from "./http";

export interface Profile {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  zoneId: number | null;
  status: string;
  createdAt: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export interface UpdateProfileRequest {
  name: string;
  phone: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface NotificationPreferencesRequest {
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export function getProfile() {
  return API.get<Profile>("/profile");
}

export function updateProfile(
  data: UpdateProfileRequest
) {
  return API.put("/profile", data);
}

export function changePassword(
  data: ChangePasswordRequest
) {
  return API.put(
    "/profile/password",
    data
  );
}

export function saveNotificationPreferences(
  data: NotificationPreferencesRequest
) {
  return API.put(
    "/profile/notifications",
    data
  );
}