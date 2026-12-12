"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ComponentProps } from "react";
import {
  Controller,
  useForm,
  type UseFormRegisterReturn,
} from "react-hook-form";

import { secondaryActionClassName } from "@/components/shared/action-links";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createEmployee, updateEmployee } from "@/lib/actions/employees";
import {
  isoToLocalDate,
  localDateToIso,
  startDateBounds,
} from "@/lib/hr/dates";
import type { DepartmentOption } from "@/lib/hr/employees";
import {
  createEmployeeFormSchema,
  type EmployeeFormInput,
} from "@/lib/validators/employee";

const controlClassName =
  "h-9 w-full rounded-sm border-outline bg-surface px-3 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const labelClassName =
  "text-xs leading-4 font-medium text-on-surface";

const hintClassName =
  "text-xs leading-4 font-medium text-on-surface-variant";

const errorClassName = "text-xs leading-4 font-medium text-error";

export function EmployeeForm({
  mode,
  employeeId,
  today,
  departments,
  cancelHref,
  startDateEditable,
  defaultValues,
}: {
  mode: "create" | "edit";
  employeeId?: string;
  today: string;
  departments: DepartmentOption[];
  cancelHref: string;
  startDateEditable: boolean;
  defaultValues: EmployeeFormInput;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const departmentKey = departments.map((department) => department.id).join("\0");
  const schema = useMemo(
    () =>
      createEmployeeFormSchema({
        today,
        departmentIds:
          departmentKey === "" ? [] : departmentKey.split("\0"),
        lockStartDate: !startDateEditable,
      }),
    [today, departmentKey, startDateEditable],
  );
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormInput>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues,
  });

  const departmentItems = departments.map((department) => ({
    value: department.id,
    label: department.name,
  }));

  return (
    <form
      noValidate
      method="post"
      aria-label={mode === "create" ? "New employee" : "Edit profile"}
      className="flex w-full max-w-[720px] flex-col gap-4 rounded-md border border-outline bg-surface p-5"
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        const result =
          mode === "create"
            ? await createEmployee(values)
            : await updateEmployee({ ...values, id: employeeId });

        if (result.ok) {
          return;
        }

        const fieldErrors = result.error.fieldErrors;
        if (fieldErrors) {
          for (const [field, messages] of Object.entries(fieldErrors)) {
            const message = messages[0];
            if (!message) {
              continue;
            }
            setError(field as keyof EmployeeFormInput, { message });
          }
        }

        if (result.error.code === "EMAIL_TAKEN") {
          setError("email", { message: result.error.message });
          return;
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
        <TextField
          id="first-name"
          label="First name"
          error={errors.firstName?.message}
          registration={register("firstName")}
          autoComplete="given-name"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="next"
          maxLength={50}
          required
        />
        <TextField
          id="last-name"
          label="Last name"
          error={errors.lastName?.message}
          registration={register("lastName")}
          autoComplete="family-name"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="next"
          maxLength={50}
          required
        />
        <TextField
          id="email"
          label="Email"
          error={errors.email?.message}
          registration={register("email")}
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          maxLength={120}
          required
        />
        <TextField
          id="phone"
          label="Phone"
          optional
          error={errors.phone?.message}
          registration={register("phone")}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          maxLength={20}
        />
        <TextField
          id="job-title"
          label="Job title"
          error={errors.jobTitle?.message}
          registration={register("jobTitle")}
          autoComplete="organization-title"
          autoCapitalize="words"
          enterKeyHint="next"
          minLength={2}
          maxLength={80}
          required
        />
        <Field className="gap-1">
          <FieldLabel htmlFor="department" className={labelClassName}>
            Department
          </FieldLabel>
          <Controller
            name="departmentId"
            control={control}
            render={({ field }) => (
              <Select
                name="departmentId"
                value={field.value === "" ? null : field.value}
                onValueChange={(value) => {
                  field.onChange(typeof value === "string" ? value : "");
                }}
                items={departmentItems}
              >
                <SelectTrigger
                  id="department"
                  onBlur={field.onBlur}
                  aria-required
                  aria-invalid={errors.departmentId ? true : undefined}
                  aria-describedby={
                    errors.departmentId ? "department-error" : undefined
                  }
                  className={`${controlClassName} data-placeholder:text-placeholder data-[size=default]:h-9`}
                >
                  <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
                  {departmentItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.departmentId?.message ? (
            <FieldError
              id="department-error"
              className={errorClassName}
              errors={[{ message: errors.departmentId.message }]}
            />
          ) : null}
        </Field>
        <TextField
          id="salary"
          label="Salary"
          labelNote="USD per year"
          error={errors.salary?.message}
          registration={register("salary")}
          type="number"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="next"
          min={0.01}
          max={10_000_000}
          step={0.01}
          required
          onWheel={(event) => {
            event.currentTarget.blur();
          }}
        />
        <StartDateField
          today={today}
          editable={startDateEditable}
          error={errors.startDate?.message}
          control={control}
        />
      </div>
      <div className="flex flex-col items-end gap-2">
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
            {mode === "create" ? "Create employee" : "Save changes"}
          </Button>
        </div>
        {mode === "create" ? (
          <p className={hintClassName}>Status after creation is Onboarding</p>
        ) : null}
      </div>
    </form>
  );
}

function TextField({
  id,
  label,
  error,
  labelNote,
  optional = false,
  registration,
  required = false,
  ...inputProps
}: {
  id: string;
  label: string;
  error?: string;
  labelNote?: string;
  optional?: boolean;
  registration: UseFormRegisterReturn;
  required?: boolean;
} & Pick<
  ComponentProps<"input">,
  | "type"
  | "autoComplete"
  | "autoCapitalize"
  | "autoCorrect"
  | "spellCheck"
  | "enterKeyHint"
  | "inputMode"
  | "minLength"
  | "maxLength"
  | "min"
  | "max"
  | "step"
  | "onWheel"
>) {
  const errorId = `${id}-error`;
  const note = labelNote ?? (optional ? "Optional" : null);

  return (
    <Field className="min-w-0 gap-1">
      <FieldLabel
        htmlFor={id}
        className={
          note
            ? `${labelClassName} flex w-full items-baseline justify-between gap-2`
            : labelClassName
        }
      >
        <span>{label}</span>
        {note ? <span className={hintClassName}>{note}</span> : null}
      </FieldLabel>
      <Input
        {...registration}
        {...inputProps}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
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

function StartDateField({
  today,
  editable,
  error,
  control,
}: {
  today: string;
  editable: boolean;
  error?: string;
  control: ReturnType<typeof useForm<EmployeeFormInput>>["control"];
}) {
  const [open, setOpen] = useState(false);
  const bounds = startDateBounds(today);
  const errorId = "start-date-error";

  return (
    <Field className="min-w-0 gap-1">
      <FieldLabel htmlFor="start-date" className={labelClassName}>
        Start date
      </FieldLabel>
      <Controller
        name="startDate"
        control={control}
        render={({ field }) => {
          const selected = field.value ? isoToLocalDate(field.value) : undefined;
          const buttonClassName = `${controlClassName} justify-between font-normal`;

          if (!editable) {
            return (
              <Button
                type="button"
                id="start-date"
                variant="outline"
                disabled
                aria-disabled
                className={buttonClassName}
              >
                <CalendarIcon aria-hidden strokeWidth={1.75} />
                <span className="flex-1 text-left">{field.value}</span>
              </Button>
            );
          }

          return (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    id="start-date"
                    variant="outline"
                    aria-required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    onBlur={field.onBlur}
                    className={`${buttonClassName} data-[empty=true]:text-placeholder`}
                    data-empty={field.value === "" ? true : undefined}
                  />
                }
              >
                <CalendarIcon aria-hidden strokeWidth={1.75} />
                <span className="flex-1 text-left">
                  {field.value === "" ? "Select a date" : field.value}
                </span>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-auto rounded-md border border-outline bg-surface p-2 shadow-sm ring-0"
              >
                <Calendar
                  mode="single"
                  weekStartsOn={1}
                  selected={selected}
                  defaultMonth={selected ?? isoToLocalDate(today)}
                  startMonth={isoToLocalDate(bounds.min)}
                  endMonth={isoToLocalDate(bounds.max)}
                  disabled={[
                    { before: isoToLocalDate(bounds.min) },
                    { after: isoToLocalDate(bounds.max) },
                  ]}
                  onSelect={(date) => {
                    field.onChange(date ? localDateToIso(date) : "");
                    field.onBlur();
                    setOpen(false);
                  }}
                  className="bg-surface"
                />
              </PopoverContent>
            </Popover>
          );
        }}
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
