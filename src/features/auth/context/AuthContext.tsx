import { useEffect, useState } from "react";

import type { ReactNode } from "react";

import {
  getCurrentUser,
  loginUser,
} from "../services/authService";

import type { AuthUser } from "../types/auth";

import { AuthContext } from "./AuthContextValue";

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

    function handleExpiredSession() {
      setUser(null);
    }

    window.addEventListener(
      "mdms-session-expired",
      handleExpiredSession
    );

    void restoreSession();

    return () => {
      active = false;

      window.removeEventListener(
        "mdms-session-expired",
        handleExpiredSession
      );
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

    setUser(user);

    return user;
  }

  function logout() {
    sessionStorage.removeItem("mdms-token");
    localStorage.removeItem("mdms-token");

    sessionStorage.removeItem("mdms-role");
    localStorage.removeItem("mdms-role");

    setUser(null);
  }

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