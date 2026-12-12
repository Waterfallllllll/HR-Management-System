"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { ConfirmDialog } from "@/components/employees/confirm-dialog";
import { SAVE_TOAST, showSavedToast } from "@/components/shared/save-toast";
import {
  dangerActionClassName,
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/shared/action-links";
import { Button } from "@/components/ui/button";
import {
  cancelOffboarding,
  completeOffboarding,
} from "@/lib/actions/offboarding";
import { OFFBOARDING_DIALOG } from "@/lib/hr/offboarding";

const errorClassName = "text-xs leading-4 font-medium text-error";

export function CompleteOffboardingDialog({
  offboardingId,
  disabled = false,
}: {
  offboardingId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  if (disabled) {
    return (
      <Button type="button" disabled className={primaryActionClassName}>
        Complete offboarding
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <ConfirmDialog
        title={OFFBOARDING_DIALOG.completeTitle}
        description={OFFBOARDING_DIALOG.completeDescription}
        confirmLabel={OFFBOARDING_DIALOG.completeConfirm}
        tone="danger"
        trigger={
          <Button type="button" className={dangerActionClassName}>
            Complete offboarding
          </Button>
        }
        onConfirm={() => {
          if (busy.current) {
            return;
          }

          busy.current = true;
          void (async () => {
            setError(null);
            const result = await completeOffboarding({ offboardingId });
            busy.current = false;
            if (!result.ok) {
              setError(result.error.message);
              return;
            }
            showSavedToast(SAVE_TOAST.offboarding, result.data.emailSent);
            router.refresh();
          })();
        }}
      />
      {error ? (
        <p className={errorClassName} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CancelOffboardingDialog({
  offboardingId,
}: {
  offboardingId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  return (
    <div className="flex flex-col items-start gap-2">
      <ConfirmDialog
        title={OFFBOARDING_DIALOG.cancelTitle}
        description={OFFBOARDING_DIALOG.cancelDescription}
        confirmLabel={OFFBOARDING_DIALOG.cancelConfirm}
        trigger={
          <Button type="button" className={secondaryActionClassName}>
            Cancel offboarding
          </Button>
        }
        onConfirm={() => {
          if (busy.current) {
            return;
          }

          busy.current = true;
          void (async () => {
            setError(null);
            const result = await cancelOffboarding({ offboardingId });
            busy.current = false;
            if (!result.ok) {
              setError(result.error.message);
              return;
            }
            router.refresh();
          })();
        }}
      />
      {error ? (
        <p className={`${errorClassName} text-right`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
