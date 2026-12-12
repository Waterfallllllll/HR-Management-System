const ERROR_LIMIT = 500;

export type EmailSendResult = {
  error: { message: string } | null;
};

export type EmailDelivery =
  | { status: "SKIPPED" }
  | { status: "SENT"; sentAt: Date }
  | { status: "FAILED"; error: string };

export function resendApiKey(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

export function emailErrorText(
  message: string,
  secrets: readonly string[],
): string {
  const trimmed = message.trim();
  let text = trimmed.length > 0 ? trimmed : "Send failed.";

  for (const secret of secrets) {
    if (secret.length > 0) {
      text = text.split(secret).join("[redacted]");
    }
  }

  return text.slice(0, ERROR_LIMIT);
}

/**
 * Решает итог письма без базы и без вызова Resend, если ключа нет.
 * Исключение отправки наружу не выходит.
 */
export async function classifyEmailDelivery(input: {
  apiKey: string | null;
  now: Date;
  send: () => Promise<EmailSendResult>;
}): Promise<EmailDelivery> {
  if (!input.apiKey) {
    return { status: "SKIPPED" };
  }

  try {
    const { error } = await input.send();
    if (error) {
      return {
        status: "FAILED",
        error: emailErrorText(error.message, [input.apiKey]),
      };
    }

    return { status: "SENT", sentAt: input.now };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Send failed.";
    return {
      status: "FAILED",
      error: emailErrorText(message, [input.apiKey]),
    };
  }
}
