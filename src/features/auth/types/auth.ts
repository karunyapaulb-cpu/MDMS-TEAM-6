export type Role =
  | "Consumer"
  | "ZoneAdmin"
  | "Enterprise";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  zoneId: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}