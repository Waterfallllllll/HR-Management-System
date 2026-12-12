import type { NextRequest } from "next/server";

import { apiData, apiError } from "@/lib/api/http";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { listAudit } from "@/lib/hr/audit-service";
import { hrError } from "@/lib/hr/errors";
import { parseAuditApiQuery } from "@/lib/validators/audit-list";

export async function GET(request: NextRequest) {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return apiError(401, session.error);
  }

  const parsed = parseAuditApiQuery(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return apiError(400, hrError.VALIDATION_ERROR);
  }

  try {
    const result = await listAudit(parsed.query);
    return apiData(result.items, {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
    });
  } catch (error) {
    console.error(
      "Audit read failed",
      error instanceof Error ? error.name : "unknown",
    );
    return apiError(500, hrError.INTERNAL);
  }
}
