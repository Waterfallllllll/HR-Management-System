import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

import { RequiredProgress } from "@/components/employees/required-progress";
import { PageDescription } from "@/components/layout/page-description";
import { LEAVE_TYPE_LABEL } from "@/lib/hr/employee-card";
import { DASHBOARD_COPY, type DashboardView } from "@/lib/hr/dashboard";

const DashboardBarChart = dynamic(
  () =>
    import("@/components/dashboard/bar-chart").then((mod) => mod.DashboardBarChart),
  {
    loading: () => (
      <div
        className="h-[260px] w-full rounded-sm bg-neutral"
        aria-hidden
      />
    ),
  },
);

const focusClassName =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const panelClassName =
  "flex min-w-0 flex-col gap-4 rounded-md border border-outline bg-surface p-5 shadow-sm";

const headingClassName = "text-base leading-6 font-semibold text-on-surface";

const nameLinkClassName = `rounded-sm text-sm leading-5 text-on-surface hover:text-primary ${focusClassName}`;

export function Overview({ view }: { view: DashboardView }) {
  return (
    <div className="flex flex-col gap-4">
      <PageDescription>Company status for today</PageDescription>
      <section aria-label="Company numbers">
        <ul className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[1024px]:grid-cols-4">
          {view.metrics.map((metric) => (
            <li key={metric.key}>
              <Link
                href={metric.href}
                className={`flex h-full flex-col gap-2 rounded-md border border-outline bg-surface p-5 shadow-sm transition-colors hover:bg-neutral ${focusClassName}`}
              >
                <span className="text-sm leading-5 text-primary">
                  {metric.label}
                </span>
                <span className="text-[30px] leading-9 font-semibold text-on-surface">
                  {metric.value}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <UpcomingLeave items={view.upcomingLeave} />
        <OpenProcesses
          items={view.openProcesses}
          moreHref={view.processesHref}
        />
      </div>
      <div
        className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2"
        style={{
          contentVisibility: "auto",
          containIntrinsicSize: "auto 360px",
        }}
      >
        <ChartPanel title={DASHBOARD_COPY.departmentTitle}>
          <DashboardBarChart
            title={DASHBOARD_COPY.departmentTitle}
            points={view.departmentChart}
            color="var(--primary)"
            valueLabel="Active employees"
            emptyLabel={DASHBOARD_COPY.chartEmpty}
          />
        </ChartPanel>
        <ChartPanel title={DASHBOARD_COPY.leaveTitle}>
          <DashboardBarChart
            title={DASHBOARD_COPY.leaveTitle}
            points={view.leaveChart}
            color="var(--primary-chart)"
            valueLabel="Approved days"
            emptyLabel={DASHBOARD_COPY.chartEmpty}
          />
        </ChartPanel>
      </div>
      <RecentActivity items={view.activity} />
    </div>
  );
}

function ChartPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={panelClassName}>
      <h2 className={headingClassName}>{title}</h2>
      {children}
    </section>
  );
}

function UpcomingLeave({ items }: { items: DashboardView["upcomingLeave"] }) {
  return (
    <section className={panelClassName} aria-labelledby="upcoming-leave-heading">
      <h2 id="upcoming-leave-heading" className={headingClassName}>
        {DASHBOARD_COPY.upcomingTitle}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm leading-5 text-on-surface-variant">
          {DASHBOARD_COPY.upcomingEmpty}
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-1 border-t border-outline py-3 first:border-t-0 first:pt-0"
            >
              <div className="flex items-baseline justify-between gap-3">
                <Link href={item.href} className={nameLinkClassName}>
                  {item.employeeName}
                </Link>
                <span className="shrink-0 text-sm leading-5 text-on-surface-variant">
                  {LEAVE_TYPE_LABEL[item.type]}
                </span>
              </div>
              <p className="text-sm leading-5 text-on-surface">
                <time dateTime={item.startDate}>{item.startDate}</time>
                {" – "}
                <time dateTime={item.endDate}>{item.endDate}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OpenProcesses({
  items,
  moreHref,
}: {
  items: DashboardView["openProcesses"];
  moreHref: string | null;
}) {
  return (
    <section className={panelClassName} aria-labelledby="open-processes-heading">
      <h2 id="open-processes-heading" className={headingClassName}>
        {DASHBOARD_COPY.processesTitle}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm leading-5 text-on-surface-variant">
          {DASHBOARD_COPY.processesEmpty}
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-2 border-t border-outline py-3 first:border-t-0 first:pt-0"
            >
              <Link href={item.href} className={nameLinkClassName}>
                {item.name}
              </Link>
              <RequiredProgress
                id={`process-${item.id}`}
                done={item.requiredDone}
                total={item.requiredTotal}
                label={item.progressLabel}
              />
            </li>
          ))}
        </ul>
      )}
      {moreHref ? (
        <Link
          href={moreHref}
          className={`self-start text-sm leading-5 text-primary hover:text-primary-hover ${focusClassName}`}
        >
          {DASHBOARD_COPY.processesMore}
        </Link>
      ) : null}
    </section>
  );
}

function RecentActivity({ items }: { items: DashboardView["activity"] }) {
  return (
    <section className={panelClassName} aria-labelledby="recent-activity-heading">
      <h2 id="recent-activity-heading" className={headingClassName}>
        {DASHBOARD_COPY.activityTitle}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm leading-5 text-on-surface-variant">
          {DASHBOARD_COPY.activityEmpty}
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-1 border-t border-outline py-3 first:border-t-0 first:pt-0"
            >
              <time
                dateTime={item.createdAt}
                className="text-xs leading-4 font-medium text-on-surface-variant"
              >
                {item.timeLabel}
              </time>
              {item.href ? (
                <Link href={item.href} className={nameLinkClassName}>
                  {item.summary}
                </Link>
              ) : (
                <p className="text-sm leading-5 text-on-surface">{item.summary}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
