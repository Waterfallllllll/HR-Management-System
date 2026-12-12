"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";

import { secondaryActionClassName } from "@/components/shared/action-links";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { adjustLeaveBalance } from "@/lib/actions/employees";
import type { LeaveBalanceYear } from "@/lib/hr/employee-card";
import {
  createBalanceAdjustmentSchema,
  type BalanceAdjustmentInput,
} from "@/lib/validators/balance";

import { ConfirmDialog } from "./confirm-dialog";

const controlClassName =
  "h-9 w-full rounded-sm border-outline bg-surface px-3 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const labelClassName = "text-xs leading-4 font-medium text-on-surface";

const hintClassName = "text-xs leading-4 font-medium text-on-surface-variant";

const errorClassName = "text-xs leading-4 font-medium text-error";

const dialogClassName =
  "w-full max-w-[min(32rem,calc(100%-2rem))]! gap-4 rounded-md border border-outline bg-surface p-5 text-on-surface shadow-none ring-0 duration-150 overscroll-contain sm:max-w-[32rem]!";

export function AdjustBalanceDialog({
  employeeId,
  today,
  balances,
}: {
  employeeId: string;
  today: string;
  balances: LeaveBalanceYear[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<BalanceAdjustmentInput | null>(null);
  const savedRef = useRef(false);
  const schema = useMemo(
    () => createBalanceAdjustmentSchema(balances),
    [balances],
  );
  const currentYear = Number(today.slice(0, 4));
  const defaultYear = balances.some((balance) => balance.year === currentYear)
    ? String(currentYear)
    : balances[0]
      ? String(balances[0].year)
      : "";
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<BalanceAdjustmentInput>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { year: defaultYear, days: "", comment: "" },
  });

  function closeForm() {
    setConfirmOpen(false);
    setOpen(false);
    setFormError(null);
    setPending(null);
    reset({ year: defaultYear, days: "", comment: "" });
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) {
            setOpen(true);
            return;
          }

          closeForm();
        }}
      >
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              className="h-auto px-0 text-sm leading-5 font-normal text-on-surface hover:bg-transparent hover:text-primary"
            />
          }
        >
          Adjust balance
        </DialogTrigger>
        <DialogContent className={dialogClassName}>
          <DialogHeader>
            <DialogTitle className="text-base leading-6 font-semibold text-on-surface">
              Adjust balance
            </DialogTitle>
          </DialogHeader>
          <form
            noValidate
            method="post"
            aria-label="Adjust balance"
            className="flex flex-col gap-4"
            onSubmit={handleSubmit((values) => {
              setFormError(null);
              setPending(values);
              setConfirmOpen(true);
            })}
          >
            {formError ? (
              <p className={errorClassName} role="alert">
                {formError}
              </p>
            ) : null}
            <YearField
              balances={balances}
              error={errors.year?.message}
              registration={register("year")}
            />
            <DaysField
              error={errors.days?.message}
              registration={register("days")}
            />
            <CommentField
              error={errors.comment?.message}
              registration={register("comment")}
            />
            <div className="flex justify-end gap-2">
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className={secondaryActionClassName}
                  />
                }
              >
                Cancel
              </DialogClose>
              <Button
                type="submit"
                className="h-9 rounded-sm bg-primary px-3 text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
              >
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        title="Save this adjustment?"
        description="This number is added to the annual leave adjustment for the selected year."
        confirmLabel="Save"
        onOpenChange={(next) => {
          setConfirmOpen(next);
          if (!next && savedRef.current) {
            savedRef.current = false;
            closeForm();
          }
        }}
        onConfirm={() => {
          if (!pending) {
            return;
          }

          const values = pending;
          void (async () => {
            setFormError(null);
            const result = await adjustLeaveBalance({
              employeeId,
              year: values.year,
              days: values.days,
              comment: values.comment,
            });

            if (!result.ok) {
              const fieldErrors = result.error.fieldErrors;
              if (fieldErrors) {
                for (const [field, messages] of Object.entries(fieldErrors)) {
                  const message = messages[0];
                  if (!message) {
                    continue;
                  }
                  setError(field as keyof BalanceAdjustmentInput, { message });
                }
              } else {
                setFormError(result.error.message);
              }
              setConfirmOpen(false);
              return;
            }

            savedRef.current = true;
            setConfirmOpen(false);
            closeForm();
            router.refresh();
          })();
        }}
      />
    </>
  );
}

function YearField({
  balances,
  error,
  registration,
}: {
  balances: LeaveBalanceYear[];
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  const errorId = "balance-year-error";

  return (
    <fieldset
      className="flex flex-col gap-1"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={labelClassName}>Year</legend>
      {balances.length === 0 ? (
        <input type="hidden" {...registration} />
      ) : (
        <div className="flex flex-col gap-2">
          {balances.map((balance) => (
            <label
              key={balance.year}
              className="flex items-center gap-2 text-sm leading-5 text-on-surface"
            >
              <input
                {...registration}
                type="radio"
                value={String(balance.year)}
                className="size-4 accent-primary"
              />
              {balance.year}
            </label>
          ))}
        </div>
      )}
      {error ? (
        <FieldError
          id={errorId}
          className={errorClassName}
          errors={[{ message: error }]}
        />
      ) : null}
    </fieldset>
  );
}

function DaysField({
  error,
  registration,
}: {
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  const errorId = "balance-days-error";
  const hintId = "balance-days-hint";

  return (
    <Field className="gap-1">
      <FieldLabel htmlFor="balance-days" className={labelClassName}>
        Days
      </FieldLabel>
      <p id={hintId} className={hintClassName}>
        A whole number from -365 to 365, except 0.
      </p>
      <Input
        {...registration}
        id="balance-days"
        required
        inputMode="text"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="next"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        className={controlClassName}
      />
      {error ? (
        <FieldError
          id={errorId}
          className={errorClassName}
          errors={[{ message: error }]}
        />
      ) : null}
    </Field>
  );
}

function CommentField({
  error,
  registration,
}: {
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  const errorId = "balance-comment-error";

  return (
    <Field className="gap-1">
      <FieldLabel htmlFor="balance-comment" className={labelClassName}>
        Comment
      </FieldLabel>
      <Textarea
        {...registration}
        id="balance-comment"
        required
        rows={3}
        minLength={3}
        maxLength={300}
        spellCheck
        enterKeyHint="done"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="min-h-20 w-full rounded-sm border-outline bg-surface px-3 py-2 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
      />
      {error ? (
        <FieldError
          id={errorId}
          className={errorClassName}
          errors={[{ message: error }]}
        />
      ) : null}
    </Field>
  );
}
