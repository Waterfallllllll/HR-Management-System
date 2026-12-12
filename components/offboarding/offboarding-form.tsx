"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { ConfirmDialog } from "@/components/employees/confirm-dialog";
import { DateField } from "@/components/leaves/date-field";
import { secondaryActionClassName } from "@/components/shared/action-links";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createOffboarding } from "@/lib/actions/offboarding";
import {
  OFFBOARDING_REASON_LABEL,
  OFFBOARDING_REASONS,
  LEAVE_TYPE_LABEL,
} from "@/lib/hr/employee-card";
import {
  OFFBOARDING_DIALOG,
  type OffboardingEmployeeOption,
} from "@/lib/hr/offboarding";
import {
  createOffboardingFormSchema,
  type OffboardingFormInput,
} from "@/lib/validators/offboarding";

const controlClassName =
  "h-9 w-full rounded-sm border-outline bg-surface px-3 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const labelClassName = "text-xs leading-4 font-medium text-on-surface";

const hintClassName = "text-xs leading-4 font-medium text-on-surface-variant";

const errorClassName = "text-xs leading-4 font-medium text-error";

const OFFBOARDING_FIELDS = [
  "employeeId",
  "terminationDate",
  "reason",
  "reasonNote",
] as const;

function isOffboardingField(
  field: string,
): field is (typeof OFFBOARDING_FIELDS)[number] {
  return (OFFBOARDING_FIELDS as readonly string[]).includes(field);
}

export function OffboardingForm({
  today,
  employees,
  cancelHref,
  defaultValues,
}: {
  today: string;
  employees: OffboardingEmployeeOption[];
  cancelHref: string;
  defaultValues: OffboardingFormInput;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [draft, setDraft] = useState<OffboardingFormInput | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const employeeKey = employees
    .map((employee) => `${employee.id}\0${employee.startDate}`)
    .join("\n");
  const schema = useMemo(
    () =>
      createOffboardingFormSchema({
        today,
        employees:
          employeeKey === ""
            ? []
            : employeeKey.split("\n").map((row) => {
                const [id, startDate] = row.split("\0");
                return { id: id ?? "", startDate: startDate ?? "" };
              }),
      }),
    [employeeKey, today],
  );
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OffboardingFormInput>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues,
  });
  const employeeId = useWatch({ control, name: "employeeId" });
  const reason = useWatch({ control, name: "reason" });
  const commentRequired = reason === "OTHER";
  const selected = employees.find((employee) => employee.id === employeeId);
  const futureLeaves = selected?.futureApprovedLeaves ?? [];
  const employeeItems = employees.map((employee) => ({
    value: employee.id,
    label: employee.name,
  }));
  const reasonItems = OFFBOARDING_REASONS.map((value) => ({
    value,
    label: OFFBOARDING_REASON_LABEL[value],
  }));

  return (
    <>
      <form
        noValidate
        method="post"
        aria-label="New offboarding"
        className="flex w-full max-w-[720px] flex-col gap-4 rounded-md border border-outline bg-surface p-5 shadow-sm"
        onSubmit={handleSubmit((values) => {
          setFormError(null);
          setDraft(values);
          setConfirmOpen(true);
        })}
      >
        {formError ? (
          <p className={errorClassName} role="alert">
            {formError}
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
          <Field className="min-w-0 gap-1">
            <FieldLabel htmlFor="offboarding-employee" className={labelClassName}>
              Employee
            </FieldLabel>
            <Controller
              name="employeeId"
              control={control}
              render={({ field }) => (
                <Select
                  name="employeeId"
                  value={field.value === "" ? null : field.value}
                  onValueChange={(value) => {
                    field.onChange(typeof value === "string" ? value : "");
                  }}
                  items={employeeItems}
                >
                  <SelectTrigger
                    ref={field.ref}
                    id="offboarding-employee"
                    onBlur={field.onBlur}
                    aria-required
                    aria-invalid={errors.employeeId ? true : false}
                    aria-describedby={
                      errors.employeeId ? "offboarding-employee-error" : undefined
                    }
                    className={`${controlClassName} data-placeholder:text-placeholder data-[size=default]:h-9`}
                  >
                    <SelectValue placeholder="Select an employee" />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
                    {employeeItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.employeeId?.message ? (
              <FieldError
                id="offboarding-employee-error"
                className={errorClassName}
                errors={[{ message: errors.employeeId.message }]}
              />
            ) : null}
          </Field>
          <Controller
            name="terminationDate"
            control={control}
            render={({ field }) => (
              <DateField
                id="offboarding-last-day"
                name="terminationDate"
                label="Last day"
                value={field.value}
                today={today}
                required
                error={errors.terminationDate?.message}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
              />
            )}
          />
        </div>
        <Field className="min-w-0 gap-1">
          <FieldLabel htmlFor="offboarding-reason" className={labelClassName}>
            Reason
          </FieldLabel>
          <Controller
            name="reason"
            control={control}
            render={({ field }) => (
              <Select
                name="reason"
                value={field.value === "" ? null : field.value}
                onValueChange={(value) => {
                  field.onChange(typeof value === "string" ? value : "");
                }}
                items={reasonItems}
              >
                <SelectTrigger
                  ref={field.ref}
                  id="offboarding-reason"
                  onBlur={field.onBlur}
                  aria-required
                  aria-invalid={errors.reason ? true : false}
                  aria-describedby={
                    errors.reason ? "offboarding-reason-error" : undefined
                  }
                  className={`${controlClassName} data-placeholder:text-placeholder data-[size=default]:h-9`}
                >
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
                  {reasonItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.reason?.message ? (
            <FieldError
              id="offboarding-reason-error"
              className={errorClassName}
              errors={[{ message: errors.reason.message }]}
            />
          ) : null}
        </Field>
        <Field className="gap-1">
          <FieldLabel
            htmlFor="offboarding-comment"
            className={`${labelClassName} flex w-full items-baseline justify-between gap-2`}
          >
            <span>Comment</span>
            {commentRequired ? null : (
              <span className={hintClassName}>Optional</span>
            )}
          </FieldLabel>
          <Textarea
            {...register("reasonNote")}
            id="offboarding-comment"
            name="reasonNote"
            required={commentRequired}
            minLength={commentRequired ? 3 : undefined}
            maxLength={500}
            enterKeyHint="done"
            aria-invalid={errors.reasonNote ? true : false}
            aria-describedby={
              errors.reasonNote ? "offboarding-comment-error" : undefined
            }
            className="min-h-24 w-full resize-y rounded-sm border-outline bg-surface px-3 py-2 text-sm leading-5 text-on-surface focus-visible:border-outline focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
          />
          {errors.reasonNote?.message ? (
            <FieldError
              id="offboarding-comment-error"
              className={errorClassName}
              errors={[{ message: errors.reasonNote.message }]}
            />
          ) : null}
        </Field>
        {futureLeaves.length > 0 ? (
          <section
            aria-labelledby="offboarding-future-leave"
            className="rounded-sm bg-neutral p-4"
          >
            <h3
              id="offboarding-future-leave"
              className="text-sm leading-5 font-semibold text-on-surface"
            >
              Future approved leave
            </h3>
            <p className="mt-1 text-sm leading-5 text-on-surface">
              The system will not cancel them. The checklist will include a task
              to review them manually.
            </p>
            <ul className="mt-3 list-disc pl-5 text-sm leading-5 text-on-surface">
              {futureLeaves.map((leave) => (
                <li key={leave.id}>
                  {LEAVE_TYPE_LABEL[leave.type]}{" "}
                  <time dateTime={leave.startDate}>{leave.startDate}</time>
                  {" – "}
                  <time dateTime={leave.endDate}>{leave.endDate}</time>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Link href={cancelHref} className={secondaryActionClassName}>
            Cancel
          </Link>
          <Button
            type="submit"
            disabled={isSubmitting || pending}
            aria-busy={isSubmitting}
            className="h-9 rounded-sm bg-primary px-3 text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
          >
            {isSubmitting || pending ? (
              <Loader2 aria-hidden className="animate-spin" strokeWidth={1.75} />
            ) : null}
            Start offboarding
          </Button>
        </div>
      </form>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={OFFBOARDING_DIALOG.startTitle}
        description={OFFBOARDING_DIALOG.startDescription}
        confirmLabel={OFFBOARDING_DIALOG.startConfirm}
        onConfirm={() => {
          if (!draft || busy.current) {
            return;
          }

          busy.current = true;
          setPending(true);
          void (async () => {
            const result = await createOffboarding(draft);
            busy.current = false;
            if (result.ok) {
              return;
            }

            setPending(false);

            const fieldErrors = result.error.fieldErrors;
            if (fieldErrors) {
              for (const [field, messages] of Object.entries(fieldErrors)) {
                const message = messages[0];
                if (!message || !isOffboardingField(field)) {
                  continue;
                }
                setError(field, { message });
              }
            }

            if (!fieldErrors) {
              setFormError(result.error.message);
            }

            setConfirmOpen(false);
          })();
        }}
      />
    </>
  );
}
