"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { primaryActionClassName } from "@/components/shared/action-links";
import { SAVE_TOAST, showSavedToast } from "@/components/shared/save-toast";
import { Button } from "@/components/ui/button";
import { completeOnboarding } from "@/lib/actions/employees";

import { ConfirmDialog } from "./confirm-dialog";

export function FinishOnboardingDialog({ employeeId }: { employeeId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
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
          void (async () => {
            setError(null);
            const result = await completeOnboarding({ employeeId });
            if (!result.ok) {
              setError(result.error.message);
              return;
            }
            showSavedToast(SAVE_TOAST.activated, result.data.emailSent);
            router.refresh();
          })();
        }}
      />
      {error ? (
        <p className="text-sm leading-5 text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
