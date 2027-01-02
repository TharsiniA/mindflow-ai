import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";
import { useAuth } from "@/hooks/use-auth";

export default function ResetPasswordPage() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const valid = /^[A-Za-z0-9_-]{43}$/.test(token);
  useEffect(() => {
    // Strip the secret fragment once it has been copied into component memory.
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);
  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold tracking-tight">Reset password</h1>
      <p className="mt-2 text-sm text-muted-foreground">Choose a new password. Other sessions will be signed out.</p>
      {!valid ? (
        <div className="mt-5 space-y-3">
          <p role="alert" className="text-sm text-destructive">This reset link is missing or invalid.</p>
          <Link to="/forgot-password" className="text-sm font-semibold text-brand">Request a new link</Link>
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          setError("");
          if (password.length < 8 || !password.trim() || new TextEncoder().encode(password).length > 72) {
            setError("Use a non-blank password of 8 or more characters and at most 72 bytes."); return;
          }
          if (password !== confirm) { setError("Passwords do not match."); return; }
          setBusy(true);
          try {
            await apiClient.post("/auth/reset-password", { token, password });
            logout();
            navigate("/login", { replace: true, state: { passwordReset: true } });
          } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
        }}>
          <label htmlFor="new-password" className="block text-sm font-medium">New password</label>
          <PasswordInput id="new-password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <label htmlFor="confirm-new-password" className="block text-sm font-medium">Confirm new password</label>
          <PasswordInput id="confirm-new-password" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">{busy ? "Updating…" : "Reset password"}</Button>
        </form>
      )}
      <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-brand">Back to sign in</Link>
    </AuthLayout>
  );
}
