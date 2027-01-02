import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    apiClient.get<{ enabled: boolean }>("/auth/password-recovery/status", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setEnabled(data.enabled);
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(apiError(failure));
      });
    return () => controller.abort();
  }, []);
  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold tracking-tight">Forgot password?</h1>
      <p className="mt-2 text-sm text-muted-foreground">Request a secure password reset link using your account email.</p>
      {enabled === false && <p role="status" className="mt-4 rounded-xl border border-border bg-muted p-3 text-sm">Email recovery is not configured yet. You can change your password from Settings if you are signed in.</p>}
      {enabled === null && !error && <p role="status" className="mt-3 text-sm">Checking recovery availability…</p>}
      <form className="mt-6 space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        if (!enabled || busy) return;
        setBusy(true); setError(""); setNotice("");
        try {
          const { data } = await apiClient.post<{ message: string }>("/auth/forgot-password", { email: email.trim() });
          setNotice(data.message);
        } catch (failure) {
          setError(apiError(failure));
        } finally { setBusy(false); }
      }}>
        <label htmlFor="recovery-email" className="block text-sm font-medium">Email address</label>
        <input id="recovery-email" type="email" autoComplete="email" required maxLength={255}
          className="h-12 w-full rounded-xl border bg-background px-3 focus-visible:ring-2 focus-visible:ring-brand"
          value={email} onChange={(event) => setEmail(event.target.value)} />
        <Button type="submit" className="w-full" disabled={!enabled || busy || !email.trim()}>{busy ? "Requesting…" : "Send reset link"}</Button>
      </form>
      {notice && <p role="status" className="mt-4 text-sm text-emerald-600 dark:text-emerald-400">{notice}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-brand">Back to sign in</Link>
    </AuthLayout>
  );
}
