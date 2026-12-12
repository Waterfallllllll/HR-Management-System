"use client";

import { useRef, type ReactElement } from "react";

import {
  dangerActionClassName,
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/shared/action-links";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const contentClassName =
  "w-full max-w-[min(32rem,calc(100%-2rem))]! gap-4 rounded-md border border-outline bg-surface p-5 text-on-surface shadow-none ring-0 duration-150 overscroll-contain sm:max-w-[32rem]!";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  open,
  onOpenChange,
  onConfirm,
  trigger,
  tone = "primary",
}: {
  title: string;
  description: string;
  confirmLabel: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onConfirm?: () => void;
  trigger?: ReactElement;
  tone?: "primary" | "danger";
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  const controlled = open !== undefined;

  return (
    <AlertDialog
      {...(controlled ? { open, onOpenChange } : { onOpenChange })}
    >
      {trigger ? <AlertDialogTrigger render={trigger} /> : null}
      <AlertDialogContent
        initialFocus={titleRef}
        className={contentClassName}
      >
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle
            ref={titleRef}
            tabIndex={-1}
            className="text-base leading-6 font-semibold text-on-surface outline-none"
          >
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-left text-sm leading-5 text-on-surface">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mx-0 mb-0 flex-row justify-end gap-2 rounded-none border-0 bg-transparent p-0">
          <AlertDialogCancel className={secondaryActionClassName}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            className={
              tone === "danger" ? dangerActionClassName : primaryActionClassName
            }
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
