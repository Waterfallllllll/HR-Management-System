import { verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db/prisma";

const FALLBACK_PASSWORD_HASH =
  "scrypt$16384$8$1$" + "00".repeat(16) + "$" + "00".repeat(64);

/** Почта сравнивается в нижнем регистре: seed хранит её так же. */
export async function authenticate(
  email: string,
  password: string,
): Promise<{ id: string } | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, passwordHash: true },
  });

  const matches = await verifyPassword(
    password,
    user?.passwordHash ?? FALLBACK_PASSWORD_HASH,
  );

  if (!user || !matches) {
    return null;
  }

  return { id: user.id };
}
