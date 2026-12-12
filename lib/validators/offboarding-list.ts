import { z } from "zod";

import { OFFBOARDING_CASE_STATUSES } from "@/lib/hr/employee-card";
import type { OffboardingCaseStatus } from "@/lib/hr/employee-card";
import {
  isOffboardingCaseStatus,
  offboardingListHref,
  type OffboardingListQuery,
} from "@/lib/hr/offboarding";

const offboardingStatusSchema = z.enum(OFFBOARDING_CASE_STATUSES);

export const offboardingListQuerySchema = z.object({
  status: offboardingStatusSchema.optional(),
  page: z.number().int().min(1),
});

export type OffboardingListSearchParams = {
  status?: string | string[];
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

export function parseOffboardingListQuery(raw: OffboardingListSearchParams): {
  query: OffboardingListQuery;
  href: string;
  redirectHref: string | null;
} {
  const status = readParam(raw.status);
  const page = readParam(raw.page);

  const statusTrimmed = status.value.trim();
  const pageTrimmed = page.value.trim();
  const pageNumber = /^\d+$/.test(pageTrimmed) ? Number(pageTrimmed) : 1;

  const query = offboardingListQuerySchema.parse({
    status: isOffboardingCaseStatus(statusTrimmed)
      ? (statusTrimmed as OffboardingCaseStatus)
      : undefined,
    page: pageNumber >= 1 ? pageNumber : 1,
  });
  const href = offboardingListHref(query);

  const received = new URLSearchParams();
  if (raw.status !== undefined) {
    received.set("status", status.value);
  }
  if (raw.page !== undefined) {
    received.set("page", page.value);
  }

  const canonical = new URLSearchParams(href.split("?")[1] ?? "");
  const redirectHref =
    status.repeated ||
    page.repeated ||
    received.toString() !== canonical.toString()
      ? href
      : null;

  return { query, href, redirectHref };
}
