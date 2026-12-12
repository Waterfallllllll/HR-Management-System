import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/current-user";
import { safeNextPath } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  const params = await searchParams;
  const nextParam = "next" in params ? params.next : undefined;
  const nextValue = Array.isArray(nextParam) ? nextParam[0] : nextParam;

  return (
    <main className="flex min-h-svh items-center justify-center bg-neutral px-4 py-6">
      <Card className="w-full max-w-[400px] gap-4 rounded-md border border-outline bg-surface px-5 shadow-sm ring-0 [--card-spacing:1.25rem]">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-sm leading-5 font-semibold text-on-primary"
          >
            N
          </span>
          <span className="text-sm leading-5 font-semibold text-on-surface">
            Northwind HR
          </span>
        </div>
        <h1
          id="sign-in-title"
          className="text-base leading-6 font-semibold text-on-surface"
        >
          Sign in for HR
        </h1>
        <LoginForm nextPath={safeNextPath(nextValue)} />
      </Card>
    </main>
  );
}
