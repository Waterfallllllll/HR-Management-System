"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/employees/confirm-dialog";
import { SAVE_TOAST, showSavedToast } from "@/components/shared/save-toast";
import {
  dangerActionClassName,
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/shared/action-links";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  approveLeaveRequest,
  cancelLeaveRequest,
  rejectLeaveRequest,
} from "@/lib/actions/leaves";
import type { LeaveType } from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";
import {
  LEAVE_DIALOG,
  approveLeaveDescription,
  cancelLeaveDescription,
  leaveRequestCommands,
  type LeaveRequestCard,
} from "@/lib/hr/leave-request";
import { rejectLeaveSchema } from "@/lib/validators/leave-decision";

const labelClassName = "text-xs leading-4 font-medium text-on-surface";

const errorClassName = "text-xs leading-4 font-medium text-error";

const contentClassName =
  "w-full max-w-[min(32rem,calc(100%-2rem))]! gap-4 rounded-md border border-outline bg-surface p-5 text-on-surface shadow-none ring-0 duration-150 overscroll-contain sm:max-w-[32rem]!";

const reasonClassName =
  "min-h-20 w-full rounded-sm border-outline bg-surface px-3 py-2 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

export function LeaveRequestActions({
  leaveRequestId,
  status,
  type,
  employeeStatus,
}: {
  leaveRequestId: string;
  status: LeaveRequestCard["status"];
  type: LeaveType;
  employeeStatus: EmployeeStatus;
}) {
  const commands = leaveRequestCommands(status, employeeStatus);

  if (commands.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {commands.includes("approve") ? (
        <ApproveLeaveDialog leaveRequestId={leaveRequestId} type={type} />
      ) : null}
      {commands.includes("reject") ? (
        <RejectLeaveDialog leaveRequestId={leaveRequestId} />
      ) : null}
      {commands.includes("cancel") ? (
        <CancelLeaveDialog leaveRequestId={leaveRequestId} type={type} />
      ) : null}
    </div>
  );
}

function ApproveLeaveDialog({
  leaveRequestId,
  type,
}: {
  leaveRequestId: string;
  type: LeaveType;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  return (
    <div className="flex flex-col items-start gap-2">
      <ConfirmDialog
        title={LEAVE_DIALOG.approveTitle}
        description={approveLeaveDescription(type)}
        confirmLabel={LEAVE_DIALOG.approveConfirm}
        trigger={
          <Button type="button" className={primaryActionClassName}>
            Approve
          </Button>
        }
        onConfirm={() => {
          if (busy.current) {
            return;
          }
          busy.current = true;
          void (async () => {
            setError(null);
            const result = await approveLeaveRequest({ leaveRequestId });
            busy.current = false;
            if (!result.ok) {
              setError(result.error.message);
              return;
            }
            showSavedToast(SAVE_TOAST.approved, result.data.emailSent);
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

function CancelLeaveDialog({
  leaveRequestId,
  type,
}: {
  leaveRequestId: string;
  type: LeaveType;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  return (
    <div className="flex flex-col items-start gap-2">
      <ConfirmDialog
        title={LEAVE_DIALOG.cancelTitle}
        description={cancelLeaveDescription(type)}
        confirmLabel={LEAVE_DIALOG.cancelConfirm}
        trigger={
          <Button type="button" className={primaryActionClassName}>
            Cancel leave
          </Button>
        }
        onConfirm={() => {
          if (busy.current) {
            return;
          }
          busy.current = true;
          void (async () => {
            setError(null);
            const result = await cancelLeaveRequest({ leaveRequestId });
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
        <p className={errorClassName} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function RejectLeaveDialog({ leaveRequestId }: { leaveRequestId: string }) {
  const router = useRouter();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ decisionNote: string }>({
    resolver: zodResolver(rejectLeaveSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { decisionNote: "" },
  });
  const reason = register("decisionNote");
  const error = errors.decisionNote?.message;
  const errorId = "leave-reason-error";

  function close() {
    setOpen(false);
    setFormError(null);
    reset({ decisionNote: "" });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setOpen(true);
          return;
        }

        close();
      }}
    >
      <AlertDialogTrigger
        render={<Button type="button" className={dangerActionClassName} />}
      >
        Reject
      </AlertDialogTrigger>
      <AlertDialogContent initialFocus={reasonRef} className={contentClassName}>
        <form
          noValidate
          method="post"
          aria-label="Reject this request"
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(async (values) => {
            setFormError(null);
            const result = await rejectLeaveRequest({
              leaveRequestId,
              decisionNote: values.decisionNote,
            });

            if (!result.ok) {
              const message = result.error.fieldErrors?.decisionNote?.[0];
              if (message) {
                setError("decisionNote", { message });
                return;
              }
              setFormError(result.error.message);
              return;
            }

            close();
            showSavedToast(SAVE_TOAST.rejected, result.data.emailSent);
            router.refresh();
          })}
        >
          {formError ? (
            <p className={errorClassName} role="alert">
              {formError}
            </p>
          ) : null}
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogTitle className="text-base leading-6 font-semibold text-on-surface">
              {LEAVE_DIALOG.rejectTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-left text-sm leading-5 text-on-surface">
              {LEAVE_DIALOG.rejectDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field className="gap-1">
            <FieldLabel htmlFor="leave-reason" className={labelClassName}>
              Reason
            </FieldLabel>
            <Textarea
              {...reason}
              ref={(node) => {
                reason.ref(node);
                reasonRef.current = node;
              }}
              id="leave-reason"
              required
              rows={3}
              minLength={3}
              maxLength={300}
              spellCheck
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className={reasonClassName}
            />
            {error ? (
              <FieldError
                id={errorId}
                className={errorClassName}
                errors={[{ message: error }]}
              />
            ) : null}
          </Field>
          <AlertDialogFooter className="mx-0 mb-0 flex-row justify-end gap-2 rounded-none border-0 bg-transparent p-0">
            <AlertDialogCancel
              type="button"
              className={secondaryActionClassName}
            >
              Cancel
            </AlertDialogCancel>
            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className={dangerActionClassName}
            >
              {LEAVE_DIALOG.rejectConfirm}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
