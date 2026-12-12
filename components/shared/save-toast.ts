"use client";

import { toast } from "sonner";

const DURATION_MS = 4000;

export const SAVE_TOAST = {
  activated: "Onboarding finished",
  approved: "Request approved",
  rejected: "Request rejected",
  offboarding: "Offboarding completed",
  emailNotSent: "Saved. The email was not sent.",
} as const;

export function showSavedToast(title: string, emailSent: boolean): void {
  toast.success(title, { duration: DURATION_MS });

  if (!emailSent) {
    toast(SAVE_TOAST.emailNotSent, { duration: DURATION_MS });
  }
}
