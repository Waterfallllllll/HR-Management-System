import { describe, expect, it, vi } from "vitest";

import {
  classifyEmailDelivery,
  emailErrorText,
  resendApiKey,
} from "@/lib/hr/email-delivery";

const now = new Date("2026-12-12T12:00:00.000Z");

describe("resend key", () => {
  it("treats a blank key as missing", () => {
    expect(resendApiKey(undefined)).toBeNull();
    expect(resendApiKey("")).toBeNull();
    expect(resendApiKey("   ")).toBeNull();
    expect(resendApiKey("  re_live  ")).toBe("re_live");
  });
});

describe("email delivery after commit", () => {
  it("skips sending when the Resend key is missing", async () => {
    const send = vi.fn();

    await expect(
      classifyEmailDelivery({ apiKey: null, now, send }),
    ).resolves.toEqual({ status: "SKIPPED" });
    expect(send).not.toHaveBeenCalled();
  });

  it("marks a successful send as sent", async () => {
    const send = vi.fn().mockResolvedValue({ error: null });

    await expect(
      classifyEmailDelivery({ apiKey: "re_live", now, send }),
    ).resolves.toEqual({ status: "SENT", sentAt: now });
    expect(send).toHaveBeenCalledOnce();
  });

  it("marks a Resend error as failed and does not throw", async () => {
    const send = vi.fn().mockResolvedValue({
      error: { message: "Invalid from address. key re_live" },
    });

    await expect(
      classifyEmailDelivery({ apiKey: "re_live", now, send }),
    ).resolves.toEqual({
      status: "FAILED",
      error: "Invalid from address. key [redacted]",
    });
  });

  it("turns a thrown send error into failed", async () => {
    const send = vi.fn().mockRejectedValue(new Error("network down re_live"));

    await expect(
      classifyEmailDelivery({ apiKey: "re_live", now, send }),
    ).resolves.toEqual({
      status: "FAILED",
      error: "network down [redacted]",
    });
  });
});

describe("email error text", () => {
  it("redacts secrets and keeps the stored text short", () => {
    const secret = "re_live";
    const text = emailErrorText(`${secret} `.repeat(40), [secret]);

    expect(text).not.toContain(secret);
    expect(text.length).toBeLessThanOrEqual(500);
    expect(emailErrorText("   ", [])).toBe("Send failed.");
  });
});
