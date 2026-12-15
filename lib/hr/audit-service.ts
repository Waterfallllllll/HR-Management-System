import { prisma } from "@/lib/db/prisma";
import {
  AUDIT_PAGE_SIZE,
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

async function readAuditPage(
  query: AuditListQuery,
): Promise<{ rows: AuditLogRow[]; total: number }> {
  const where = query.entityType ? { entityType: query.entityType } : undefined;

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
      select: {
        id: true,
        createdAt: true,
        action: true,
        entityType: true,
        entityId: true,
        actor: { select: { name: true } },
      },
    }),
  ]);

  const labels = await recordLabels(logs);

  return {
    total,
    rows: logs.map((log) => ({
      id: log.id,
      createdAt: log.createdAt.toISOString(),
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      actorName: log.actor.name,
      recordLabel: labels.get(`${log.entityType}:${log.entityId}`) ?? "",
    })),
  };
}

/** Журнал читается из PostgreSQL. Страница и `GET /api/audit` вызывают одну функцию. */
export async function listAudit(
  query: AuditListQuery,
): Promise<AuditListResult> {
  if (!process.env.DATABASE_URL) {
    return buildAuditList([], query);
  }

  // Страница режется в SQL: полный журнал в память не поднимаем.
  const { rows, total } = await readAuditPage(query);
  const page = buildAuditList(rows, {
    page: 1,
    entityType: query.entityType,
  });

  return {
    items: page.items,
    page: query.page,
    pageSize: AUDIT_PAGE_SIZE,
    total,
  };
}
