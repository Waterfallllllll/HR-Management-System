import { prisma } from "@/lib/db/prisma";
import {
  buildAuditList,
  type AuditEntityType,
  type AuditListQuery,
  type AuditListResult,
  type AuditLogRow,
} from "@/lib/hr/audit";

function personName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

async function recordLabels(
  logs: readonly { entityType: string; entityId: string }[],
): Promise<Map<string, string>> {
  const employeeIds = new Set<string>();
  const leaveIds = new Set<string>();
  const offboardingIds = new Set<string>();

  for (const log of logs) {
    if (log.entityType === "Employee") {
      employeeIds.add(log.entityId);
    } else if (log.entityType === "LeaveRequest") {
      leaveIds.add(log.entityId);
    } else if (log.entityType === "OffboardingRecord") {
      offboardingIds.add(log.entityId);
    }
  }

  const [employees, leaves, offboarding] = await Promise.all([
    employeeIds.size === 0
      ? Promise.resolve([])
      : prisma.employee.findMany({
          where: { id: { in: [...employeeIds] } },
          select: { id: true, firstName: true, lastName: true },
        }),
    leaveIds.size === 0
      ? Promise.resolve([])
      : prisma.leaveRequest.findMany({
          where: { id: { in: [...leaveIds] } },
          select: {
            id: true,
            employee: { select: { firstName: true, lastName: true } },
          },
        }),
    offboardingIds.size === 0
      ? Promise.resolve([])
      : prisma.offboardingRecord.findMany({
          where: { id: { in: [...offboardingIds] } },
          select: {
            id: true,
            employee: { select: { firstName: true, lastName: true } },
          },
        }),
  ]);

  const labels = new Map<string, string>();
  for (const employee of employees) {
    labels.set(
      `Employee:${employee.id}`,
      personName(employee.firstName, employee.lastName),
    );
  }
  for (const leave of leaves) {
    labels.set(
      `LeaveRequest:${leave.id}`,
      personName(leave.employee.firstName, leave.employee.lastName),
    );
  }
  for (const record of offboarding) {
    labels.set(
      `OffboardingRecord:${record.id}`,
      personName(record.employee.firstName, record.employee.lastName),
    );
  }
  return labels;
}

async function readAuditRows(
  entityType: AuditEntityType | undefined,
): Promise<AuditLogRow[]> {
  const logs = await prisma.auditLog.findMany({
    where: entityType ? { entityType } : undefined,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      createdAt: true,
      action: true,
      entityType: true,
      entityId: true,
      actor: { select: { name: true } },
    },
  });
  const labels = await recordLabels(logs);

  return logs.map((log) => ({
    id: log.id,
    createdAt: log.createdAt.toISOString(),
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    actorName: log.actor.name,
    recordLabel: labels.get(`${log.entityType}:${log.entityId}`) ?? "",
  }));
}

/** Журнал читается из PostgreSQL. Страница и `GET /api/audit` вызывают одну функцию. */
export async function listAudit(
  query: AuditListQuery,
): Promise<AuditListResult> {
  if (!process.env.DATABASE_URL) {
    return buildAuditList([], query);
  }

  return buildAuditList(await readAuditRows(query.entityType), query);
}
