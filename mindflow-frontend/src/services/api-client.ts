import axios from "axios";
import { tokenStorage } from "@/lib/token-storage";
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  timeout: 90000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});
apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token && !["/auth/login", "/auth/register"].includes(config.url || ""))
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
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (!error.response)
      return "Unable to reach the server. Check your connection and try again.";
    if (error.response.status >= 500)
      return "The server encountered an error. Please try again.";
    return error.response.data?.message || "Request failed. Please try again.";
  }
  return "Something went wrong. Please try again.";
}
export default apiClient;
