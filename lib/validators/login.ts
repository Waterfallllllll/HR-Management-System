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

export function parseLogin(
  input: unknown,
):
  | { ok: true; data: LoginValues }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  return { ok: true, data: parsed.data };
}

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field !== "string") {
      continue;
    }

    const messages = fieldErrors[field] ?? [];
    if (!messages.includes(issue.message)) {
      messages.push(issue.message);
    }
    fieldErrors[field] = messages;
  }

  return fieldErrors;
}
