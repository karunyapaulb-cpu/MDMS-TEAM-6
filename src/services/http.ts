import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use((config) => {
  const token =
    sessionStorage.getItem("mdms-token") || localStorage.getItem("mdms-token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? "";
    const publicAuthPaths = [
      "/auth/login",
      "/auth/forgot-password",
      "/auth/reset-password",
      "/auth/validate-reset-token",
    ];
    const token = sessionStorage.getItem("mdms-token") || localStorage.getItem("mdms-token");
    const authenticatedRequest = token && error.config?.headers?.Authorization === `Bearer ${token}`;

    if (
      error.response?.status === 401 &&
      authenticatedRequest &&
      url !== "/auth/logout" &&
      !publicAuthPaths.includes(url)
    ) {
      sessionStorage.removeItem("mdms-token");
      localStorage.removeItem("mdms-token");
      sessionStorage.removeItem("mdms-role");
      localStorage.removeItem("mdms-role");
      window.location.replace("/session-expired");
    }

    return Promise.reject(error);
  },
);

export default API;
