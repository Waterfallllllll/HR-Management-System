import type { Prisma } from "@/generated/prisma/client";
import { formatDecisionTime } from "@/lib/hr/leave-request";

export const AUDIT_PAGE_SIZE = 20;

export const AUDIT_ENTITY_TYPES = [
  "Employee",
  "LeaveRequest",
  "OffboardingRecord",
] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

export const AUDIT_ENTITY_LABEL: Record<AuditEntityType, string> = {
  Employee: "Employees",
  LeaveRequest: "Leave",
  OffboardingRecord: "Offboarding",
};

export const AUDIT_ACTIONS = [
  "LOGIN",
  "CREATE_EMPLOYEE",
  "UPDATE_EMPLOYEE",
  "ADJUST_LEAVE_BALANCE",
  "UPDATE_ONBOARDING_TASK",
  "ACTIVATE_EMPLOYEE",
  "CREATE_LEAVE",
  "APPROVE_LEAVE",
  "REJECT_LEAVE",
  "CANCEL_LEAVE",
  "CREATE_OFFBOARDING",
  "UPDATE_OFFBOARDING_TASK",
  "COMPLETE_OFFBOARDING",
  "CANCEL_OFFBOARDING",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** Английская подпись события. Имя enum на экран не выводится. */
export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  LOGIN: "Signed in",
  CREATE_EMPLOYEE: "Employee created",
  UPDATE_EMPLOYEE: "Profile updated",
  ADJUST_LEAVE_BALANCE: "Leave balance adjusted",
  UPDATE_ONBOARDING_TASK: "Onboarding task updated",
  ACTIVATE_EMPLOYEE: "Onboarding finished",
  CREATE_LEAVE: "Request created",
  APPROVE_LEAVE: "Request approved",
  REJECT_LEAVE: "Request rejected",
  CANCEL_LEAVE: "Leave cancelled",
  CREATE_OFFBOARDING: "Offboarding started",
  UPDATE_OFFBOARDING_TASK: "Offboarding task updated",
  COMPLETE_OFFBOARDING: "Offboarding completed",
  CANCEL_OFFBOARDING: "Offboarding cancelled",
};

const RECORD_LABEL: Record<AuditEntityType, string> = {
  Employee: "Employee",
  LeaveRequest: "Leave",
  OffboardingRecord: "Offboarding",
};

const RECORD_PATH: Record<AuditEntityType, string> = {
  Employee: "/employees",
  LeaveRequest: "/leaves",
  OffboardingRecord: "/offboarding",
};

const RECORD_ID = /^[A-Za-z0-9_-]+$/;
const EMPTY_RECORD = "—";

export type AuditLogRow = {
  id: string;
  createdAt: string;
  action: string;
  entityType: string;
  entityId: string;
  actorName: string;
  recordLabel: string;
};

export type AuditListQuery = {
  entityType?: AuditEntityType;
  page: number;
};

export type AuditListItem = {
  id: string;
  createdAt: string;
  timeLabel: string;
  event: string;
  recordLabel: string;
  href: string | null;
  actorName: string;
};

export type AuditListResult = {
  items: AuditListItem[];
  page: number;
  pageSize: number;
  total: number;
};

export function isAuditEntityType(value: string): value is AuditEntityType {
  return AUDIT_ENTITY_TYPES.some((type) => type === value);
}

export function isAuditAction(value: string): value is AuditAction {
  return AUDIT_ACTIONS.some((action) => action === value);
}

export function auditListHref(query: Partial<AuditListQuery>): string {
  const params = new URLSearchParams();

  if (query.entityType) {
    params.set("entityType", query.entityType);
  }

  if (query.page && query.page > 1) {
    params.set("page", String(query.page));
  }

  const search = params.toString();
  return search === "" ? "/audit" : `/audit?${search}`;
}

function recordHref(entityType: string, entityId: string): string | null {
  if (!isAuditEntityType(entityType) || !RECORD_ID.test(entityId)) {
    return null;
  }

  return `${RECORD_PATH[entityType]}/${entityId}`;
}

function recordText(entityType: string, recordLabel: string): string {
  const label = recordLabel.trim();
  if (label !== "") {
    return label;
  }

  if (isAuditEntityType(entityType)) {
    return RECORD_LABEL[entityType];
  }

  return EMPTY_RECORD;
}

function timeValue(iso: string): number {
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

function toItem(row: AuditLogRow): AuditListItem | null {
  if (!RECORD_ID.test(row.id) || !isAuditAction(row.action)) {
    return null;
  }

  const timeLabel = formatDecisionTime(row.createdAt);
  const actorName = row.actorName.trim();
  if (!timeLabel || actorName === "") {
    return null;
  }

  return {
    id: row.id,
    createdAt: row.createdAt,
    timeLabel,
    event: AUDIT_ACTION_LABEL[row.action],
    recordLabel: recordText(row.entityType, row.recordLabel),
    href: recordHref(row.entityType, row.entityId),
    actorName,
  };
}

export function buildAuditList(
  rows: readonly AuditLogRow[],
  query: AuditListQuery,
): AuditListResult {
  const visible = rows
    .filter((row) =>
      query.entityType === undefined
        ? true
        : row.entityType === query.entityType,
    )
    .flatMap((row) => {
      const item = toItem(row);
      return item === null ? [] : [item];
    })
    .sort(
      (left, right) =>
        timeValue(right.createdAt) - timeValue(left.createdAt) ||
        right.id.localeCompare(left.id),
    );

  const start = (query.page - 1) * AUDIT_PAGE_SIZE;

  return {
    items: visible.slice(start, start + AUDIT_PAGE_SIZE),
    page: query.page,
    pageSize: AUDIT_PAGE_SIZE,
    total: visible.length,
  };
}

export type WriteAuditLogInput = {
  actorId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Prisma.InputJsonValue;
};

/** Журнал пишется в той же транзакции, что и изменение. */
export async function writeAuditLog(
  tx: Prisma.TransactionClient,
  input: WriteAuditLogInput,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      summary: input.summary,
      ...(input.metadata === undefined ? {} : { metadata: input.metadata }),
    },
  });
}

/** Пока нет сервиса чтения журнала из базы — пустой список. */
export async function listAudit(
  query: AuditListQuery,
): Promise<AuditListResult> {
  return buildAuditList([], query);
}
