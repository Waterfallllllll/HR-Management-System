import { apiData, apiError } from "@/lib/api/http";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { todayIso } from "@/lib/hr/dates";
import { getDashboard } from "@/lib/hr/dashboard";
import { hrError } from "@/lib/hr/errors";

export async function GET() {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return apiError(401, session.error);
  }

  try {
    const data = await getDashboard(todayIso());
    return apiData(data);
  } catch (error) {
    console.error(
      "Dashboard read failed",
      error instanceof Error ? error.name : "unknown",
    );
    return apiError(500, hrError.INTERNAL);
  }
}
