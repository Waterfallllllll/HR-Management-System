import { randomBytes, scrypt as scryptCallback } from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function scrypt(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      keyLength,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (error, derived) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derived);
      },
    );
  });
}

/**
 * Пароль в базе: `scrypt$16384$8$1$<saltHex>$<hashHex>`.
 * Соль 16 байт, ключ 64 байта. Само значение пароля сюда не попадает.
 */
export async function hashPassword(password: string): Promise<string> {
  if (password.trim() === "") {
    throw new Error("Password is empty.");
  }

  const salt = randomBytes(SALT_LENGTH);
  const derived = await scrypt(password, salt, KEY_LENGTH);

  if (!Buffer.isBuffer(derived) || derived.length !== KEY_LENGTH) {
    throw new Error("Password hash could not be derived.");
  }

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}
