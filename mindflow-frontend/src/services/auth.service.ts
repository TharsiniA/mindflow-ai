import apiClient from "./api-client";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from "@/types/auth.types";
export const authService = {
  login: async (body: LoginRequest) =>
    (await apiClient.post<AuthResponse>("/auth/login", body)).data,
  register: async (body: RegisterRequest) =>
    (await apiClient.post<User>("/auth/register", body)).data,
  me: async (signal?: AbortSignal) =>
    (await apiClient.get<User>("/auth/me", { signal })).data,
};
