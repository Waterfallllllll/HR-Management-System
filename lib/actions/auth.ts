"use server";

import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/actions/result";
import { authenticate } from "@/lib/auth/authenticate";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth/session-cookie";
import { safeNextPath } from "@/lib/auth/session";
import { hrError } from "@/lib/hr/errors";
import { parseLogin } from "@/lib/validators/login";

export async function login(input: unknown): Promise<ActionResult<null>> {
  const parsed = parseLogin(input);
  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        ...hrError.VALIDATION_ERROR,
        fieldErrors: parsed.fieldErrors,
      },
    };
  }

  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) {
    return { ok: false, error: hrError.INVALID_CREDENTIALS };
  }

  try {
    await setSessionCookie(user.id);
  } catch (error) {
    if (error instanceof Error && error.message === "SESSION_SECRET is not configured.") {
      console.error("SESSION_SECRET is not configured.");
      return { ok: false, error: hrError.INTERNAL };
    }

    throw error;
  }

  redirect(safeNextPath(readNext(input)));
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}

function readNext(input: unknown): string | undefined {
  if (!input || typeof input !== "object" || !("next" in input)) {
    return undefined;
  }

  const value = input.next;
  return typeof value === "string" ? value : undefined;
}
