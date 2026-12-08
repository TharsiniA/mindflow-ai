import { z } from "zod";
const email = z.string().trim().email("Enter a valid email address").max(255);
export const loginSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "Enter your password")
    .refine(
      (v) => new TextEncoder().encode(v).length <= 72,
      "Password is too long",
    ),
});
export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, "Enter your name").max(100),
    email,
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72)
      .refine(
        (v) => v.trim().length > 0 && new TextEncoder().encode(v).length <= 72,
        "Use a non-blank password of at most 72 bytes",
      ),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
