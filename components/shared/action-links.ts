import { buttonVariants } from "@/components/ui/button";

const focusClassName =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

export const primaryActionClassName = buttonVariants({
  className: `h-9 rounded-sm bg-primary px-3 text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover ${focusClassName}`,
});

export const secondaryActionClassName = buttonVariants({
  variant: "outline",
  className: `h-9 rounded-sm border-outline bg-surface px-3 text-sm leading-5 font-normal text-secondary hover:bg-neutral hover:text-secondary ${focusClassName}`,
});

export const dangerActionClassName = `inline-flex h-9 items-center justify-center rounded-sm bg-error px-3 text-sm leading-5 font-normal text-on-error hover:bg-on-error-container ${focusClassName}`;
