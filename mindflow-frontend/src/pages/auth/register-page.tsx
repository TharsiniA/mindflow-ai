import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { useAuth } from "@/hooks/use-auth";
import { registerSchema } from "@/lib/auth-validation";
import { authService } from "@/services/auth.service";
import { apiError } from "@/services/api-client";
import type { RegisterRequest } from "@/types/auth.types";

type Form = RegisterRequest & { confirmPassword: string };

export default function RegisterPage() {
  const auth = useAuth();
  const navigate = useNavigate();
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
  } = useForm<Form>({ resolver: zodResolver(registerSchema) });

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

  function cancelRegister() {
    abortController?.abort();
    setAbortController(null);
    setSubmitting(false);
    setSlowWait(false);
    setError("Registration cancelled. Please try again.");
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Start building your personal knowledge workspace.
      </p>
      <form
        noValidate
        className="mt-7 space-y-4"
        onSubmit={handleSubmit(async (data) => {
          if (submitting) return;
          setError("");
          setSubmitting(true);
          setSlowWait(false);

          const controller = new AbortController();
          setAbortController(controller);
          const timer = window.setTimeout(() => setSlowWait(true), 4000);

          try {
            await authService.register(
              {
                fullName: data.fullName,
                email: data.email,
                password: data.password,
              },
              controller.signal,
            );
            navigate("/login", { replace: true, state: { registered: true } });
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
        {(
          [
            {
              name: "fullName",
              label: "Full name",
              type: "text",
              auto: "name",
            },
            {
              name: "email",
              label: "Email address",
              type: "email",
              auto: "email",
            },
            {
              name: "password",
              label: "Password",
              type: "password",
              auto: "new-password",
            },
            {
              name: "confirmPassword",
              label: "Confirm password",
              type: "password",
              auto: "new-password",
            },
          ] as const
        ).map((field) => (
          <div key={field.name}>
            <label
              htmlFor={field.name}
              className="mb-2 block text-sm font-medium"
            >
              {field.label}
            </label>
            {field.type === "password" ? (
              <PasswordInput
                id={field.name}
                autoComplete={field.auto}
                {...register(field.name)}
                aria-invalid={!!errors[field.name]}
              />
            ) : (
              <input
                id={field.name}
                type={field.type}
                autoComplete={field.auto}
                {...register(field.name)}
                aria-invalid={!!errors[field.name]}
                className="h-12 w-full rounded-xl border border-input bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            )}
            {errors[field.name] && (
              <p role="alert" className="mt-1 text-sm text-destructive">
                {errors[field.name]?.message}
              </p>
            )}
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Use at least 8 characters for your password.
        </p>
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
              onClick={cancelRegister}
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
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-brand">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
