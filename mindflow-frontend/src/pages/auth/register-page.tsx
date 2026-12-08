import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(registerSchema) });
  if (auth.user) return <Navigate to="/dashboard" replace />;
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
          setError("");
          try {
            await authService.register({
              fullName: data.fullName,
              email: data.email,
              password: data.password,
            });
            navigate("/login", { replace: true, state: { registered: true } });
          } catch (e) {
            setError(apiError(e));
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
          {isSubmitting ? "Creating account…" : "Create account"}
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
