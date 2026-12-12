import Link from "next/link";

import { LeaveRequestActions } from "@/components/leaves/leave-request-actions";
import { StatusBadge } from "@/components/shared/status-badge";
import { LEAVE_TYPE_LABEL } from "@/lib/hr/employee-card";
import { leaveEstimateLabel } from "@/lib/hr/leave-days";
import {
  formatDecisionTime,
  leaveCountExplanation,
  showsDecisionNote,
  type LeaveRequestCard as LeaveRequestCardData,
} from "@/lib/hr/leave-request";

export function LeaveRequestCard({
  request,
}: {
  request: LeaveRequestCardData;
}) {
  const decidedBy = request.decidedByName?.trim() ?? "";
  const decidedAtLabel = formatDecisionTime(request.decidedAt);
  const showReason = showsDecisionNote(request.status);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 min-[1024px]:flex-row min-[1024px]:items-start min-[1024px]:justify-between">
        <div className="min-w-0">
          <h2
            id="leave-request-heading"
            className="text-2xl leading-8 font-semibold break-words"
          >
            <Link
              href={`/employees/${request.employeeId}`}
              className="rounded-sm text-on-surface hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {request.employeeName}
            </Link>
          </h2>
        </div>
        <div className="flex flex-col items-start gap-3 min-[1024px]:items-end">
          <StatusBadge kind="leave" status={request.status} />
          <LeaveRequestActions
            leaveRequestId={request.id}
            status={request.status}
            type={request.type}
            employeeStatus={request.employeeStatus}
          />
        </div>
      </header>
      <section
        aria-labelledby="leave-request-heading"
        className="rounded-md border border-outline bg-surface p-5 shadow-sm"
      >
        <dl className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
          <Definition term="Type" value={LEAVE_TYPE_LABEL[request.type]} />
          <div className="min-w-0">
            <dt className="text-xs leading-4 font-medium text-on-surface-variant">
              Dates
            </dt>
            <dd className="text-sm leading-5 text-on-surface">
              <time dateTime={request.startDate}>{request.startDate}</time>
              {" – "}
              <time dateTime={request.endDate}>{request.endDate}</time>
            </dd>
          </div>
          <Definition
            term="Days"
            value={leaveEstimateLabel(request.type, request.countedDays)}
          />
          <Definition term="Comment" value={displayText(request.comment)} />
          {decidedBy !== "" ? (
            <Definition term="Decided by" value={decidedBy} />
          ) : null}
          {decidedAtLabel && request.decidedAt ? (
            <div className="min-w-0">
              <dt className="text-xs leading-4 font-medium text-on-surface-variant">
                Decided
              </dt>
              <dd className="text-sm leading-5 text-on-surface">
                <time dateTime={request.decidedAt}>{decidedAtLabel}</time>
              </dd>
            </div>
          ) : null}
          {showReason ? (
            <Definition term="Reason" value={displayText(request.decisionNote)} />
          ) : null}
        </dl>
      </section>
      <section
        aria-labelledby="leave-count-heading"
        className="rounded-md border border-outline bg-surface p-5 shadow-sm"
      >
        <h3
          id="leave-count-heading"
          className="text-base leading-6 font-semibold text-on-surface"
        >
          How the days were counted
        </h3>
        <p className="mt-2 text-sm leading-5 text-on-surface">
          {leaveCountExplanation(request.type)}
        </p>
      </section>
    </div>
  );
}

function displayText(value: string | null): string {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? "—" : trimmed;
}

function Definition({ term, value }: { term: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs leading-4 font-medium text-on-surface-variant">
        {term}
      </dt>
      <dd className="text-sm leading-5 break-words whitespace-pre-wrap text-on-surface">
        {value}
      </dd>
    </div>
  );
}
