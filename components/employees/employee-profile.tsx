import { AdjustBalanceDialog } from "@/components/employees/adjust-balance-dialog";
import { formatUsd } from "@/lib/format/usd";
import {
  balanceDisplayYears,
  canAdjustBalance,
  formatAnnualAvailability,
  type EmployeeCard,
} from "@/lib/hr/employee-card";

export function EmployeeProfile({
  employee,
  today,
}: {
  employee: EmployeeCard;
  today: string;
}) {
  const years = balanceDisplayYears(today);

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="employee-tab-profile"
        className="rounded-md border border-outline bg-surface p-5 shadow-sm"
      >
        <dl className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
          <Definition term="Email" value={employee.email} />
          <Definition term="Phone" value={employee.phone ?? "—"} />
          <Definition term="Salary" value={formatUsd(employee.salary)} />
          <Definition term="Start date" value={employee.startDate} date />
          {employee.terminationDate ? (
            <Definition
              term="Termination date"
              value={employee.terminationDate}
              date
            />
          ) : null}
        </dl>
      </section>
      <section
        aria-labelledby="annual-leave-heading"
        className="rounded-md border border-outline bg-surface p-5 shadow-sm"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-start gap-3 min-[1024px]:flex-row min-[1024px]:items-center min-[1024px]:justify-between">
            <h3
              id="annual-leave-heading"
              className="text-base leading-6 font-semibold text-on-surface"
            >
              Annual leave
            </h3>
            {canAdjustBalance(employee.status) ? (
              <AdjustBalanceDialog
                employeeId={employee.id}
                today={today}
                balances={employee.balances}
              />
            ) : null}
          </div>
          <ul className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
            {years.map((year) => {
              const balance = employee.balances.find(
                (item) => item.year === year,
              );

              return (
                <li key={year}>
                  <p className="text-xs leading-4 font-medium text-on-surface-variant">
                    {year}
                  </p>
                  {balance ? (
                    <p className="text-sm leading-5 text-on-surface">
                      {formatAnnualAvailability(balance)}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Definition({
  term,
  value,
  date = false,
}: {
  term: string;
  value: string;
  date?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs leading-4 font-medium text-on-surface-variant">
        {term}
      </dt>
      <dd className="text-sm leading-5 break-words text-on-surface">
        {date ? <time dateTime={value}>{value}</time> : value}
      </dd>
    </div>
  );
}
