import API from "../../../services/http";

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
} from "../types/auth";

export function loginUser(data: LoginRequest) {
  return API.post<LoginResponse>("/auth/login", data);
}

export function getCurrentUser() {
  return API.get<AuthUser>("/auth/me");
}

export function forgotPassword(email: string) {
  return API.post("/auth/forgot-password", {
    email,
  });
}

export function logoutUser(expired: boolean) {
  return API.post("/auth/logout", null, {
    params: { expired },
    timeout: 5000,
  });
}

export function validateResetToken(token: string) {
  return API.get<{ valid: boolean }>(
    "/auth/validate-reset-token",
    {
      params: { token },
    }
  );
}

export function resetPassword(
  token: string,
  newPassword: string
) {
  return API.post("/auth/reset-password", {
    token,
    newPassword,
  });
}
