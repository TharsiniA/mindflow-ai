import { useEffect, useState, type ReactNode } from "react";
import axios from "axios";
import { AuthContext } from "@/hooks/use-auth";
import { tokenStorage } from "@/lib/token-storage";
import { authService } from "@/services/auth.service";
import { apiError } from "@/services/api-client";
import type { LoginRequest, User } from "@/types/auth.types";
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const ended = () => {
      setUser(null);
      setError(null);
      setLoading(false);
    };
    window.addEventListener("mindflow-session-ended", ended);
    if (tokenStorage.get()) {
      authService
        .me(controller.signal)
        .then((profile) => {
          if (!controller.signal.aborted && tokenStorage.get())
            setUser(profile);
        })
        .catch((e) => {
          if (controller.signal.aborted) return;
          if (
            axios.isAxiosError(e) &&
            [401, 403, 404].includes(e.response?.status || 0)
          ) {
            tokenStorage.clear();
            setUser(null);
          } else setError(apiError(e));
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }
    return () => {
      controller.abort();
      window.removeEventListener("mindflow-session-ended", ended);
    };
  }, [attempt]);
  async function login(body: LoginRequest, signal?: AbortSignal) {
    const response = await authService.login(body, signal);
    tokenStorage.set(response.token);
    setUser(response.user);
    setError(null);
  }
  function logout() {
    tokenStorage.clear();
    setUser(null);
    setError(null);
    setLoading(false);
  }
  function retry() {
    setError(null);
    setLoading(true);
    setAttempt((n) => n + 1);
  }
  return (
    <AuthContext.Provider
      value={{ user, loading, error, login, logout, retry }}
    >
      {children}
    </AuthContext.Provider>
  );
}
