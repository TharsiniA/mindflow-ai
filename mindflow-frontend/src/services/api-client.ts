import axios from "axios";
import { tokenStorage } from "@/lib/token-storage";
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  timeout: 90000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});
apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token && !["/auth/login", "/auth/register", "/auth/forgot-password", "/auth/reset-password", "/auth/password-recovery/status"].includes(config.url || ""))
    config.headers.Authorization = `Bearer ${token}`;
  return config;
});
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      tokenStorage.get() &&
      error.config?.headers.Authorization === `Bearer ${tokenStorage.get()}`
    ) {
      tokenStorage.clear();
      window.dispatchEvent(new Event("mindflow-session-ended"));
    }
    return Promise.reject(error);
  },
);
export function apiError(error: unknown): string {
  if (axios.isCancel(error)) {
    return "Request cancelled. You can try again whenever you are ready.";
  }
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.code === "ERR_CANCELED") {
      return "Request cancelled. You can try again whenever you are ready.";
    }
    if (
      error.code === "ECONNABORTED" ||
      error.message.toLowerCase().includes("timeout")
    ) {
      return "The request timed out while waiting for the server. If the server is waking up, please try again.";
    }
    if (!error.response) {
      return "Unable to reach the server. Check your connection and try again.";
    }
    if ([502, 503, 504].includes(error.response.status)) {
      return (
        error.response.data?.message ||
        "The service is temporarily unavailable. Please try again."
      );
    }
    if (error.response.status >= 500) {
      return "The server encountered an error. Please try again.";
    }
    return error.response.data?.message || "Request failed. Please try again.";
  }
  return "Something went wrong. Please try again.";
}
export default apiClient;
