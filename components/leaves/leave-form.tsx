"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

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
import { createLeaveRequest } from "@/lib/actions/leaves";
import {
  LEAVE_TYPE_LABEL,
  LEAVE_TYPES,
} from "@/lib/hr/employee-card";
import { leaveEstimate } from "@/lib/hr/leave-days";
import type { LeaveEmployeeOption } from "@/lib/hr/leaves";
import {
  createLeaveFormSchema,
  type LeaveFormInput,
} from "@/lib/validators/leave";

const controlClassName =
  "h-9 w-full rounded-sm border-outline bg-surface px-3 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const labelClassName = "text-xs leading-4 font-medium text-on-surface";

const hintClassName = "text-xs leading-4 font-medium text-on-surface-variant";

const errorClassName = "text-xs leading-4 font-medium text-error";

export function LeaveForm({
  today,
  employees,
  holidays,
  cancelHref,
  defaultValues,
}: {
  today: string;
  employees: LeaveEmployeeOption[];
  holidays: readonly string[];
  cancelHref: string;
  defaultValues: LeaveFormInput;
}) {
  const employeeKey = employees
    .map((employee) => `${employee.id}\0${employee.startDate}`)
    .join("\n");
  const [formError, setFormError] = useState<string | null>(null);
  const holidayKey = holidays.join("\n");
  const schema = useMemo(
    () =>
      createLeaveFormSchema({
        employees:
          employeeKey === ""
            ? []
            : employeeKey.split("\n").map((row) => {
                const [id, startDate] = row.split("\0");
                return { id: id ?? "", startDate: startDate ?? "" };
              }),
        holidays: holidayKey === "" ? [] : holidayKey.split("\n"),
      }),
    [employeeKey, holidayKey],
  );
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LeaveFormInput>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues,
  });
  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });
  const leaveType = useWatch({ control, name: "type" });
  const estimate = leaveEstimate(startDate, endDate, leaveType, holidays);
  const commentRequired = leaveType === "OTHER";
  const employeeItems = employees.map((employee) => ({
    value: employee.id,
    label: employee.name,
  }));
  const typeItems = LEAVE_TYPES.map((type) => ({
    value: type,
    label: LEAVE_TYPE_LABEL[type],
  }));

  return (
    <form
      noValidate
      method="post"
      aria-label="New request"
      className="flex w-full max-w-[720px] flex-col gap-4 rounded-md border border-outline bg-surface p-5 shadow-sm"
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const result = await createLeaveRequest(values);

        if (result.ok) {
          return;
        }

        const fieldErrors = result.error.fieldErrors;
        if (fieldErrors) {
          for (const [field, messages] of Object.entries(fieldErrors)) {
            const message = messages[0];
            if (!message || !isLeaveField(field)) {
              continue;
            }
            setError(field, { message });
          }
        }

        if (!fieldErrors) {
          setFormError(result.error.message);
        }
      })}
    >
      {formError ? (
        <p className={errorClassName} role="alert">
          {formError}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
        <Field className="min-w-0 gap-1">
          <FieldLabel htmlFor="leave-employee" className={labelClassName}>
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
                  id="leave-employee"
                  onBlur={field.onBlur}
                  aria-required
                  aria-invalid={errors.employeeId ? true : false}
                  aria-describedby={
                    errors.employeeId ? "leave-employee-error" : undefined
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
              id="leave-employee-error"
              className={errorClassName}
              errors={[{ message: errors.employeeId.message }]}
            />
          ) : null}
        </Field>
        <Field className="min-w-0 gap-1">
          <FieldLabel htmlFor="leave-type" className={labelClassName}>
            Type
          </FieldLabel>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select
                name="type"
                value={field.value === "" ? null : field.value}
                onValueChange={(value) => {
                  field.onChange(typeof value === "string" ? value : "");
                }}
                items={typeItems}
              >
                <SelectTrigger
                  ref={field.ref}
                  id="leave-type"
                  onBlur={field.onBlur}
                  aria-required
                  aria-invalid={errors.type ? true : false}
                  aria-describedby={errors.type ? "leave-type-error" : undefined}
                  className={`${controlClassName} data-placeholder:text-placeholder data-[size=default]:h-9`}
                >
                  <SelectValue placeholder="Select a type" />
                </SelectTrigger>
                <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
                  {typeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.type?.message ? (
            <FieldError
              id="leave-type-error"
              className={errorClassName}
              errors={[{ message: errors.type.message }]}
            />
          ) : null}
        </Field>
      </div>
      <div className="flex flex-col gap-4 min-[1024px]:flex-row min-[1024px]:items-start">
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
          <Controller
            name="startDate"
            control={control}
            render={({ field }) => (
              <DateField
                id="leave-start"
                name="startDate"
                label="Start"
                value={field.value}
                today={today}
                required
                error={errors.startDate?.message}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
              />
            )}
          />
          <Controller
            name="endDate"
            control={control}
            render={({ field }) => (
              <DateField
                id="leave-end"
                name="endDate"
                label="End"
                value={field.value}
                today={today}
                required
                error={errors.endDate?.message}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
              />
            )}
          />
        </div>
        {estimate ? (
          <p
            role="status"
            className="flex items-baseline gap-2 text-sm leading-5 text-on-surface min-[1024px]:pt-5"
          >
            <span>{estimate}</span>
            <span className={hintClassName}>Estimate</span>
          </p>
        ) : null}
      </div>
      <Field className="gap-1">
        <FieldLabel
          htmlFor="leave-comment"
          className={`${labelClassName} flex w-full items-baseline justify-between gap-2`}
        >
          <span>Comment</span>
          {commentRequired ? null : <span className={hintClassName}>Optional</span>}
        </FieldLabel>
        <Textarea
          {...register("comment")}
          id="leave-comment"
          name="comment"
          required={commentRequired}
          minLength={commentRequired ? 3 : undefined}
          maxLength={500}
          enterKeyHint="done"
          aria-invalid={errors.comment ? true : false}
          aria-describedby={errors.comment ? "leave-comment-error" : undefined}
          className="min-h-24 w-full resize-y rounded-sm border-outline bg-surface px-3 py-2 text-sm leading-5 text-on-surface focus-visible:border-outline focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
        />
        {errors.comment?.message ? (
          <FieldError
            id="leave-comment-error"
            className={errorClassName}
            errors={[{ message: errors.comment.message }]}
          />
        ) : null}
      </Field>
      <div className="flex flex-wrap justify-end gap-2">
        <Link href={cancelHref} className={secondaryActionClassName}>
          Cancel
        </Link>
        <Button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="h-9 rounded-sm bg-primary px-3 text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
        >
          {isSubmitting ? (
            <Loader2 aria-hidden className="animate-spin" strokeWidth={1.75} />
          ) : null}
          Create request
        </Button>
      </div>
    </form>
  );
}

function isLeaveField(field: string): field is keyof LeaveFormInput {
  return (
    field === "employeeId" ||
    field === "type" ||
    field === "startDate" ||
    field === "endDate" ||
    field === "comment"
  );
}
