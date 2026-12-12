"use client";

import { CalendarIcon } from "lucide-react";
import { useState, type Ref } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { isoToLocalDate, localDateToIso } from "@/lib/hr/dates";

const controlClassName =
  "h-9 w-full justify-between rounded-sm border-outline bg-surface px-3 text-sm leading-5 font-normal text-on-surface focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const labelClassName = "text-xs leading-4 font-medium text-on-surface";

const errorClassName = "text-xs leading-4 font-medium text-error";

export function DateField({
  id,
  label,
  name,
  value,
  today,
  onChange,
  onBlur,
  error,
  required = false,
  className = "min-w-0",
  inputRef,
}: {
  id: string;
  label: string;
  name?: string;
  value: string;
  today: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  className?: string;
  inputRef?: Ref<HTMLButtonElement>;
}) {
  const [open, setOpen] = useState(false);
  const errorId = `${id}-error`;
  const selected = value === "" ? undefined : isoToLocalDate(value);

  return (
    <Field className={`${className} gap-1`}>
      <FieldLabel htmlFor={id} className={labelClassName}>
        {label}
      </FieldLabel>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              ref={inputRef}
              type="button"
              id={id}
              variant="outline"
              aria-required={required || undefined}
              aria-invalid={error ? true : false}
              aria-describedby={error ? errorId : undefined}
              onBlur={onBlur}
              className={`${controlClassName} data-[empty=true]:text-placeholder`}
              data-empty={value === "" ? true : undefined}
            />
          }
        >
          <CalendarIcon aria-hidden strokeWidth={1.75} />
          <span className="flex-1 text-left">
            {value === "" ? "Select a date" : value}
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
            onSelect={(date) => {
              onChange(date ? localDateToIso(date) : "");
              onBlur?.();
              setOpen(false);
            }}
            className="bg-surface"
          />
        </PopoverContent>
      </Popover>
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
