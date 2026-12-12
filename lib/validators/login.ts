import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter an email.")
    .pipe(z.email("Enter a valid email.")),
  password: z.string().min(1, "Enter a password."),
});

export type LoginValues = z.infer<typeof loginSchema>;
