import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { useAuth } from "@/hooks/use-auth";
import { loginSchema } from "@/lib/auth-validation";
import { apiError } from "@/services/api-client";
import type { LoginRequest } from "@/types/auth.types";
export default function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({ resolver: zodResolver(loginSchema) });
  if (auth.user) return <Navigate to="/dashboard" replace />;
  return (
    <AuthLayout>
      <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Sign in to continue your learning journey.
      </p>
      {location.state?.registered && (
        <p role="status" className="mt-4 text-sm text-emerald-600">
          Account created. Sign in to get started.
        </p>
      )}
      <form
        noValidate
        className="mt-8 space-y-5"
        onSubmit={handleSubmit(async (data) => {
          setError("");
          try {
            await auth.login(data);
            navigate("/dashboard", { replace: true });
          } catch (e) {
            setError(apiError(e));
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
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <button
          disabled={isSubmitting || auth.loading}
          className="brand-gradient h-12 w-full rounded-xl font-semibold text-white disabled:opacity-50"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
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
