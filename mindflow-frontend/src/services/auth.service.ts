import apiClient from "./api-client";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from "@/types/auth.types";
export const authService = {
  login: async (body: LoginRequest, signal?: AbortSignal) =>
    (
      await apiClient.post<AuthResponse>("/auth/login", body, {
        signal,
        timeout: 65000,
      })
    ).data,
  register: async (body: RegisterRequest, signal?: AbortSignal) =>
    (
      await apiClient.post<User>("/auth/register", body, {
        signal,
        timeout: 65000,
      })
    ).data,
  me: async (signal?: AbortSignal) =>
    (await apiClient.get<User>("/auth/me", { signal, timeout: 65000 })).data,
  warmup: (signal?: AbortSignal) =>
    apiClient.get("/health", { signal, timeout: 65000 }).catch(() => undefined),
};
