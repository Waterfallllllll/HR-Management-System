/**
 * usedDays за год равен сумме countedDays заявок ANNUAL + APPROVED
 * этого сотрудника за этот год. Ожидающие, отклонённые и отменённые
 * в сумму не входят. Больничный и другие типы остаток не меняют.
 */

export type BalanceSnapshot = {
  employeeId: string;
  year: number;
  usedDays: number;
};

export type ApprovedAnnualLeave = {
  employeeId: string;
  year: number;
  countedDays: number;
};

export type BalanceMismatch = {
  employeeId: string;
  year: number;
  usedDays: number | null;
  countedDays: number;
};

function balanceKey(employeeId: string, year: number): string {
  return `${employeeId}\0${year}`;
}

export function findLeaveBalanceMismatches(
  balances: readonly BalanceSnapshot[],
  approvedAnnual: readonly ApprovedAnnualLeave[],
): BalanceMismatch[] {
  const counted = new Map<string, number>();

  for (const leave of approvedAnnual) {
    const key = balanceKey(leave.employeeId, leave.year);
    counted.set(key, (counted.get(key) ?? 0) + leave.countedDays);
  }

  const used = new Map<string, number>();
  const mismatches: BalanceMismatch[] = [];

  for (const balance of balances) {
    const key = balanceKey(balance.employeeId, balance.year);
    if (used.has(key)) {
      mismatches.push({
        employeeId: balance.employeeId,
        year: balance.year,
        usedDays: balance.usedDays,
        countedDays: counted.get(key) ?? 0,
      });
      continue;
    }

    used.set(key, balance.usedDays);
    const sum = counted.get(key) ?? 0;
    if (sum !== balance.usedDays) {
      mismatches.push({
        employeeId: balance.employeeId,
        year: balance.year,
        usedDays: balance.usedDays,
        countedDays: sum,
      });
    }
  }

  for (const [key, sum] of counted) {
    if (used.has(key) || sum === 0) {
      continue;
    }

    const separator = key.indexOf("\0");
    mismatches.push({
      employeeId: key.slice(0, separator),
      year: Number(key.slice(separator + 1)),
      usedDays: null,
      countedDays: sum,
    });
  }

  return mismatches;
}

export function formatBalanceMismatches(
  mismatches: readonly BalanceMismatch[],
): string {
  return mismatches
    .map(
      (item) =>
        `${item.employeeId} ${item.year}: usedDays ${item.usedDays ?? "missing"}, approved countedDays ${item.countedDays}`,
    )
    .join("\n");
}
