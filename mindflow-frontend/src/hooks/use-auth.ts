import { createContext, useContext } from "react";
import type { LoginRequest, User } from "@/types/auth.types";
export const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (body: LoginRequest, signal?: AbortSignal) => Promise<void>;
  logout: () => void;
  retry: () => void;
} | null>(null);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required");
  return context;
}
