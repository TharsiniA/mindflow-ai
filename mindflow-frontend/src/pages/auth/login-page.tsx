import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { useAuth } from "@/hooks/use-auth";
import { loginSchema } from "@/lib/auth-validation";
import { apiError } from "@/services/api-client";
import { authService } from "@/services/auth.service";
import type { LoginRequest } from "@/types/auth.types";

export default function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slowWait, setSlowWait] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(
    null,
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    const controller = new AbortController();
    void authService.warmup(controller.signal);
    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      abortController?.abort();
    };
  }, [abortController]);

  if (auth.user) return <Navigate to="/dashboard" replace />;

  function cancelLogin() {
    abortController?.abort();
    setAbortController(null);
    setSubmitting(false);
    setSlowWait(false);
    setError("Sign-in cancelled. Please try again.");
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Sign in to continue your learning journey.
      </p>
      {location.state?.registered && (
        <p role="status" className="mt-4 text-sm text-emerald-600 dark:text-emerald-400">
          Account created. Sign in to get started.
        </p>
      )}
      {auth.loading && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
        >
          <span>Checking saved session…</span>
          <button
            type="button"
            className="font-semibold text-brand underline"
            onClick={() => auth.logout()}
          >
            Sign in manually
          </button>
        </div>
      )}
      <form
        noValidate
        className="mt-8 space-y-5"
        onSubmit={handleSubmit(async (data) => {
          if (submitting) return;
          setError("");
          setSubmitting(true);
          setSlowWait(false);

          const controller = new AbortController();
          setAbortController(controller);
          const timer = window.setTimeout(() => setSlowWait(true), 4000);

          try {
            await auth.login(data, controller.signal);
            navigate("/dashboard", { replace: true });
          } catch (e) {
            if (!controller.signal.aborted) {
              setError(apiError(e));
            }
          } finally {
            window.clearTimeout(timer);
            setAbortController((prev) => (prev === controller ? null : prev));
            setSubmitting(false);
            setSlowWait(false);
          }
        })}
      >
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-medium">
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register("email")}
            aria-invalid={!!errors.email}
            className="h-12 w-full rounded-xl border border-input bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
          {errors.email && (
            <p role="alert" className="mt-1 text-sm text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-medium">
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            {...register("password")}
            aria-invalid={!!errors.password}
          />
          {errors.password && (
            <p role="alert" className="mt-1 text-sm text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>
        <div className="text-right">
          <Link className="text-sm font-semibold text-brand hover:underline" to="/forgot-password">
            Forgot password?
          </Link>
        </div>
        {location.state?.passwordReset && (
          <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">
            Password updated. Sign in with your new password.
          </p>
        )}
        {submitting && slowWait && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand/5 p-3 text-xs text-muted-foreground"
          >
            <span>
              Server is waking up — first request on free hosting may take up to a minute.
            </span>
            <button
              type="button"
              onClick={cancelLogin}
              className="shrink-0 font-semibold text-brand underline"
            >
              Cancel
            </button>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <button
          disabled={submitting || auth.loading}
          className="brand-gradient flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold text-white disabled:opacity-50"
        >
          {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to MindFlow?{" "}
        <Link className="font-semibold text-brand" to="/register">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
