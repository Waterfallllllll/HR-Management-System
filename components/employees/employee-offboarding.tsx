import Link from "next/link";
import { UserMinus } from "lucide-react";

import { secondaryActionClassName } from "@/components/shared/action-links";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { RequiredProgress } from "@/components/employees/required-progress";
import {
  canStartOffboarding,
  OFFBOARDING_REASON_LABEL,
  requiredProgressLabel,
  type EmployeeCard,
} from "@/lib/hr/employee-card";

export function EmployeeOffboarding({ employee }: { employee: EmployeeCard }) {
  const offboarding = employee.offboarding;
  const showStart = canStartOffboarding(
    employee.status,
    offboarding?.status ?? null,
  );
  const startHref = `/offboarding/new?employeeId=${employee.id}`;

  return (
    <section
      aria-labelledby="employee-tab-offboarding"
      className="flex flex-col gap-4"
    >
      {offboarding ? (
        <div className="rounded-md border border-outline bg-surface p-5 shadow-sm">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base leading-6 font-semibold text-on-surface">
                Offboarding
              </h3>
              <StatusBadge kind="offboarding" status={offboarding.status} />
            </div>
            <dl className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
              <div>
                <dt className="text-xs leading-4 font-medium text-on-surface-variant">
                  Last day
                </dt>
                <dd className="text-sm leading-5 text-on-surface">
                  <time dateTime={offboarding.terminationDate}>
                    {offboarding.terminationDate}
                  </time>
                </dd>
              </div>
              <div>
                <dt className="text-xs leading-4 font-medium text-on-surface-variant">
                  Reason
                </dt>
                <dd className="text-sm leading-5 text-on-surface">
                  {OFFBOARDING_REASON_LABEL[offboarding.reason]}
                </dd>
              </div>
            </dl>
            <RequiredProgress
              id={`employee-${employee.id}-offboarding`}
              done={offboarding.requiredDone}
              total={offboarding.requiredTotal}
              label={requiredProgressLabel(
                offboarding.requiredDone,
                offboarding.requiredTotal,
              )}
            />
            <Link
              href={`/offboarding/${offboarding.id}`}
              className={`${secondaryActionClassName} w-fit`}
            >
              Go to offboarding
            </Link>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={UserMinus}
          title="No offboarding cases"
          description="A case creates a checklist and does not change access by itself"
          action={
            showStart
              ? { href: startHref, label: "Start offboarding" }
              : undefined
          }
        />
      )}
      {offboarding && showStart ? (
        <Link href={startHref} className={`${secondaryActionClassName} w-fit`}>
          Start offboarding
        </Link>
      ) : null}
    </section>
  );
}
