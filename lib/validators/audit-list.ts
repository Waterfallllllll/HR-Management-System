import { z } from "zod";

import {
  AUDIT_ENTITY_TYPES,
  auditListHref,
  isAuditEntityType,
  type AuditEntityType,
  type AuditListQuery,
} from "@/lib/hr/audit";

const auditEntityTypeSchema = z.enum(AUDIT_ENTITY_TYPES);

export const auditListQuerySchema = z.object({
  entityType: auditEntityTypeSchema.optional(),
  page: z.number().int().min(1),
});

export type AuditListSearchParams = {
  entityType?: string | string[];
  page?: string | string[];
};

type ReadParam = {
  value: string;
  repeated: boolean;
};

function readParam(value: string | string[] | undefined): ReadParam {
  if (Array.isArray(value)) {
    return { value: value[0] ?? "", repeated: true };
  }

  return { value: value ?? "", repeated: false };
}

export function parseAuditListQuery(raw: AuditListSearchParams): {
  query: AuditListQuery;
  href: string;
  redirectHref: string | null;
} {
  const entityType = readParam(raw.entityType);
  const page = readParam(raw.page);

  const entityTrimmed = entityType.value.trim();
  const pageTrimmed = page.value.trim();
  const pageNumber = /^\d+$/.test(pageTrimmed) ? Number(pageTrimmed) : 1;

  const query = auditListQuerySchema.parse({
    entityType: isAuditEntityType(entityTrimmed)
      ? (entityTrimmed as AuditEntityType)
      : undefined,
    page: pageNumber >= 1 ? pageNumber : 1,
  });
  const href = auditListHref(query);

  const received = new URLSearchParams();
  if (raw.entityType !== undefined) {
    received.set("entityType", entityType.value);
  }
  if (raw.page !== undefined) {
    received.set("page", page.value);
  }

  const canonical = new URLSearchParams(href.split("?")[1] ?? "");
  const redirectHref =
    entityType.repeated ||
    page.repeated ||
    received.toString() !== canonical.toString()
      ? href
      : null;

  return { query, href, redirectHref };
}

function readSearchValue(params: URLSearchParams, key: string): string | null {
  const values = params.getAll(key);
  if (values.length !== 1) {
    return null;
  }

  return values[0] ?? null;
}

/** Строгий query для `GET /api/audit`. Неверный фильтр — отказ, без подстановки. */
export function parseAuditApiQuery(
  params: URLSearchParams,
): { ok: true; query: AuditListQuery } | { ok: false } {
  const entityValues = params.getAll("entityType");
  const pageValues = params.getAll("page");

  if (entityValues.length > 1 || pageValues.length > 1) {
    return { ok: false };
  }

  let entityType: AuditEntityType | undefined;
  if (entityValues.length === 1) {
    const value = readSearchValue(params, "entityType");
    if (!value || !isAuditEntityType(value)) {
      return { ok: false };
    }
    entityType = value;
  }

  let page = 1;
  if (pageValues.length === 1) {
    const value = readSearchValue(params, "page");
    if (!value || !/^[1-9]\d*$/.test(value)) {
      return { ok: false };
    }

    page = Number(value);
    if (!Number.isSafeInteger(page)) {
      return { ok: false };
    }
  }

  return {
    ok: true,
    query: auditListQuerySchema.parse({ entityType, page }),
  };
}
