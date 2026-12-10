import { useCallback, useEffect, useState } from "react";

import type { ReactNode } from "react";

import {
  getCurrentUser,
  loginUser,
  logoutUser,
} from "../services/authService";

import type { AuthUser } from "../types/auth";

import { AuthContext } from "./AuthContextValue";
import { activityKey } from "../../../shared/hooks/useIdleLogout";

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token =
          sessionStorage.getItem("mdms-token") ||
          localStorage.getItem("mdms-token");

        if (token) {
          const response = await getCurrentUser();

          if (active) {
            setUser(response.data);
          }
        }
      } catch {
        sessionStorage.removeItem("mdms-token");
        localStorage.removeItem("mdms-token");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function login(
    email: string,
    password: string,
    remember: boolean
  ) {
    const response = await loginUser({
      email,
      password,
    });

    const { token, user } = response.data;

    sessionStorage.removeItem("mdms-token");
    localStorage.removeItem("mdms-token");

    const storage = remember
      ? localStorage
      : sessionStorage;

    storage.setItem("mdms-token", token);
    localStorage.setItem(activityKey(user.id), String(Date.now()));

    setUser(user);

    return user;
  }

  const userId = user?.id;
  const logout = useCallback(async (expired = false) => {
    try {
      await logoutUser(expired);
    } catch {
      // Clear local authentication if the API is unreachable or the token expired.
    } finally {
      sessionStorage.removeItem("mdms-token");
      localStorage.removeItem("mdms-token");
      sessionStorage.removeItem("mdms-role");
      localStorage.removeItem("mdms-role");
      if (userId != null) localStorage.removeItem(activityKey(userId));
      setUser(null);
    }
  }, [userId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
