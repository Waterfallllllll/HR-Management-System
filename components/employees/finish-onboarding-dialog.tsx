"use client";

import { primaryActionClassName } from "@/components/shared/action-links";
import { Button } from "@/components/ui/button";

import { ConfirmDialog } from "./confirm-dialog";

export function FinishOnboardingDialog() {
  return (
    <ConfirmDialog
      title="Finish onboarding?"
      description="The employee status becomes Active."
      confirmLabel="Make active"
      trigger={
        <Button type="button" className={primaryActionClassName}>
          Finish onboarding
        </Button>
      }
      onConfirm={() => {
        // completeOnboarding появится вместе с сервисом сотрудников.
      }}
    />
  );
}
