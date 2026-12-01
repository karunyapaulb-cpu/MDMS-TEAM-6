import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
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

    if (error.response?.status === 401 && !url.includes("/auth/login")) {
      sessionStorage.removeItem("mdms-token");
      localStorage.removeItem("mdms-token");

      window.dispatchEvent(new Event("mdms-session-expired"));
    }

    return Promise.reject(error);
  },
);

export default API;
