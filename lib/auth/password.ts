import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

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

const STORED_HASH =
  /^scrypt\$16384\$8\$1\$([0-9a-f]{32})\$([0-9a-f]{128})$/;

/**
 * Сравнение через `timingSafeEqual`. Неверный формат строки — отказ,
 * но scrypt всё равно считается, чтобы ветка не отличалась по времени.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const match = STORED_HASH.exec(stored);
  const salt = match ? Buffer.from(match[1], "hex") : Buffer.alloc(SALT_LENGTH);
  const expected = match ? Buffer.from(match[2], "hex") : Buffer.alloc(KEY_LENGTH);

  let derived: Buffer;
  try {
    derived = await scrypt(password, salt, KEY_LENGTH);
  } catch {
    return false;
  }

  if (!match || derived.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(derived, expected);
}
