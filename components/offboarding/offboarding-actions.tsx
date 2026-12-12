"use client";

import { ConfirmDialog } from "@/components/employees/confirm-dialog";
import {
  dangerActionClassName,
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/shared/action-links";
import { Button } from "@/components/ui/button";
import { OFFBOARDING_DIALOG } from "@/lib/hr/offboarding";

export function CompleteOffboardingDialog({
  disabled = false,
}: {
  disabled?: boolean;
}) {
  if (disabled) {
    return (
      <Button type="button" disabled className={primaryActionClassName}>
        Complete offboarding
      </Button>
    );
  }

  return (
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
        // completeOffboarding появится вместе с сервисом увольнения.
      }}
    />
  );
}

export function CancelOffboardingDialog() {
  return (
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
        // cancelOffboarding появится вместе с сервисом увольнения.
      }}
    />
  );
}
