"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginSchema, type LoginValues } from "@/lib/validators/login";

const controlClassName =
  "h-9 rounded-sm border-outline bg-surface px-3 text-sm leading-5 text-on-surface placeholder:text-placeholder focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

export function LoginForm() {
  const [credentialsError, setCredentialsError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const emailError = errors.email?.message;
  const passwordError = errors.password?.message;

  return (
    <form
      noValidate
      method="post"
      className="flex flex-col gap-4"
      aria-labelledby="sign-in-title"
      onSubmit={handleSubmit(() => {
        // Сообщение «Incorrect email or password.» появится здесь, когда действие входа начнёт проверять сессию.
        setCredentialsError(null);
      })}
    >
      <FieldGroup className="gap-4">
        <Field className="gap-1">
          <FieldLabel
            htmlFor="email"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Email
          </FieldLabel>
          <Input
            {...register("email")}
            id="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            enterKeyHint="next"
            required
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "email-error" : undefined}
            className={controlClassName}
          />
          {emailError ? (
            <FieldError
              id="email-error"
              className="text-xs leading-4 font-medium text-error"
              errors={[{ message: emailError }]}
            />
          ) : null}
        </Field>
        <Field className="gap-1">
          <FieldLabel
            htmlFor="password"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Password
          </FieldLabel>
          <Input
            {...register("password")}
            id="password"
            type="password"
            autoComplete="current-password"
            enterKeyHint="done"
            required
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? "password-error" : undefined}
            className={controlClassName}
          />
          {passwordError ? (
            <FieldError
              id="password-error"
              className="text-xs leading-4 font-medium text-error"
              errors={[{ message: passwordError }]}
            />
          ) : null}
        </Field>
      </FieldGroup>
      {credentialsError ? (
        <p
          role="alert"
          className="rounded-sm bg-error-container px-3 py-2 text-sm leading-5 text-on-error-container"
        >
          {credentialsError}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="h-9 w-full rounded-sm bg-primary text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
      >
        {isSubmitting ? (
          <Loader2 aria-hidden className="animate-spin" strokeWidth={1.75} />
        ) : null}
        Sign in
      </Button>
    </form>
  );
}
