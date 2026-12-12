import Link from "next/link";

import { RequiredProgress } from "@/components/employees/required-progress";
import { TaskRow } from "@/components/employees/task-row";
import {
  CancelOffboardingDialog,
  CompleteOffboardingDialog,
} from "@/components/offboarding/offboarding-actions";
import { StatusBadge } from "@/components/shared/status-badge";
import { LEAVE_TYPE_LABEL } from "@/lib/hr/employee-card";
import {
  futureLeaveSummary,
  offboardingCommandsVisible,
  offboardingFinishState,
  offboardingProgressLabel,
  offboardingReasonLabel,
  offboardingTaskCounts,
  orderedOffboardingTasks,
  type OffboardingRecordCard,
} from "@/lib/hr/offboarding";

export function OffboardingCard({
  record,
  today,
}: {
  record: OffboardingRecordCard;
  today: string;
}) {
  const tasks = orderedOffboardingTasks(record.tasks);
  const progress = offboardingTaskCounts(tasks);
  const finish = offboardingFinishState(record.status, tasks);
  const commandsVisible = offboardingCommandsVisible(record.status);
  const progressLabel = offboardingProgressLabel(
    progress.done,
    progress.total,
  );
  const showCancel = record.status === "IN_PROGRESS";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 min-[1024px]:flex-row min-[1024px]:items-start min-[1024px]:justify-between">
        <div className="min-w-0">
          <h2
            id="offboarding-record-heading"
            className="text-2xl leading-8 font-semibold break-words"
          >
            <Link
              href={`/employees/${record.employeeId}`}
              className="rounded-sm text-on-surface hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {record.employeeName}
            </Link>
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 min-[1024px]:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-xs leading-4 font-medium text-on-surface-variant">
                Last day
              </dt>
              <dd className="text-sm leading-5 text-on-surface">
                <time dateTime={record.terminationDate}>
                  {record.terminationDate}
                </time>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs leading-4 font-medium text-on-surface-variant">
                Reason
              </dt>
              <dd className="text-sm leading-5 text-on-surface">
                {offboardingReasonLabel(record.reason)}
              </dd>
            </div>
            {record.reasonNote ? (
              <div className="min-w-0 min-[1024px]:col-span-2">
                <dt className="text-xs leading-4 font-medium text-on-surface-variant">
                  Comment
                </dt>
                <dd className="text-sm leading-5 break-words whitespace-pre-wrap text-on-surface">
                  {record.reasonNote}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="flex flex-col items-start gap-3 min-[1024px]:items-end">
          <StatusBadge kind="offboarding" status={record.status} />
          {showCancel ? (
            <CancelOffboardingDialog offboardingId={record.id} />
          ) : null}
        </div>
      </header>
      <section
        aria-labelledby="offboarding-record-heading"
        className="rounded-md border border-outline bg-surface p-5 shadow-sm"
      >
        <div className="flex flex-col gap-4">
          <RequiredProgress
            id={`offboarding-${record.id}`}
            done={progress.done}
            total={progress.total}
            label={progressLabel}
          />
          {finish.kind === "ready" ? (
            <div className="rounded-sm bg-primary-container p-4 text-primary">
              <CompleteOffboardingDialog offboardingId={record.id} />
            </div>
          ) : null}
          {finish.kind === "blocked" ? (
            <div className="flex flex-col items-start gap-2">
              <CompleteOffboardingDialog offboardingId={record.id} disabled />
              <p className="text-sm leading-5 text-on-surface">
                Finish the required offboarding tasks first.
              </p>
              <ul className="list-disc pl-5 text-sm leading-5 text-on-surface">
                {finish.remaining.map((title) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {record.futureApprovedLeaves.length > 0 ? (
            <div className="rounded-sm bg-neutral p-4">
              <p className="text-sm leading-5 text-on-surface">
                {futureLeaveSummary(record.futureApprovedLeaves)}
              </p>
              <ul className="mt-2 list-disc pl-5 text-sm leading-5 text-on-surface">
                {record.futureApprovedLeaves.map((leave) => (
                  <li key={leave.id}>
                    {LEAVE_TYPE_LABEL[leave.type]}{" "}
                    <time dateTime={leave.startDate}>{leave.startDate}</time>
                    {" – "}
                    <time dateTime={leave.endDate}>{leave.endDate}</time>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <ul>
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                commandsVisible={commandsVisible}
                process="offboarding"
              />
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
