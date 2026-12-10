import { createContext } from "react";

import type { AuthUser } from "../types/auth";

export interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;

  login: (
    email: string,
    password: string,
    remember: boolean
  ) => Promise<AuthUser>;

  logout: (expired?: boolean) => Promise<void>;
}

export const AuthContext =
  createContext<AuthContextType | null>(null);
