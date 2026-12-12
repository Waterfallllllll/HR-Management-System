import { cn } from "cn";
import Link from "next/link";

import { RequiredProgress } from "@/components/employees/required-progress";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import type { OnboardingQueueCard } from "@/lib/hr/onboarding";

export function OnboardingQueue({ items }: { items: OnboardingQueueCard[] }) {
  return (
    <ul aria-label="Open onboarding" className="flex flex-col gap-4">
      {items.map((card) => (
        <li key={card.id}>
          <Link
            href={card.href}
            className="block rounded-md border border-outline bg-surface p-5 shadow-sm transition-colors hover:bg-neutral"
          >
            <article className="flex flex-col gap-4">
              <header className="flex flex-col items-start gap-2 min-[1024px]:flex-row min-[1024px]:items-start min-[1024px]:justify-between">
                <div className="min-w-0">
                  <h2 className="text-base leading-6 font-semibold text-on-surface">
                    {card.firstName} {card.lastName}
                  </h2>
                  <p className="text-sm leading-5 text-on-surface-variant">
                    {card.jobTitle} · {card.departmentName}
                  </p>
                </div>
                {card.readyToActivate ? <ReadyToActivateBadge /> : null}
              </header>
              <p className="text-sm leading-5 text-on-surface">
                <span className="text-on-surface-variant">Start date </span>
                <time dateTime={card.startDate}>{card.startDate}</time>
              </p>
              <RequiredProgress
                id={`onboarding-${card.id}`}
                done={card.requiredDone}
                total={card.requiredTotal}
                label={card.progressLabel}
              />
              {card.upcomingTasks.length > 0 ? (
                <ul>
                  {card.upcomingTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start gap-3 border-t border-outline py-3 first:border-t-0"
                    >
                      <StatusBadge kind="task" status={task.status} />
                      <p className="min-w-0 flex-1 text-sm leading-5 text-on-surface">
                        {task.title}
                      </p>
                      <div
                        className={cn(
                          "shrink-0 text-right text-sm leading-5",
                          task.overdue ? "text-warning" : "text-on-surface",
                        )}
                      >
                        <time dateTime={task.dueDate}>{task.dueDate}</time>
                        {task.overdue ? <p>Overdue</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ReadyToActivateBadge() {
  return (
    <Badge className="h-auto gap-1.5 rounded-full border-0 bg-primary-container px-2 py-0.5 text-xs leading-4 font-medium text-primary-hover">
      <span aria-hidden className="size-1.5 rounded-full bg-primary" />
      Ready to activate
    </Badge>
  );
}
