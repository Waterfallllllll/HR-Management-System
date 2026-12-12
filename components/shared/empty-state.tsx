import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { primaryActionClassName } from "@/components/shared/action-links";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-outline bg-surface px-5 py-10 text-center shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-full bg-neutral-container">
        <Icon
          aria-hidden
          className="size-5 text-on-surface-variant"
          strokeWidth={1.75}
        />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-base leading-6 font-semibold text-on-surface">
          {title}
        </h2>
        <p className="text-sm leading-5 text-on-surface-variant">{description}</p>
      </div>
      {action ? (
        <Link href={action.href} className={primaryActionClassName}>
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
