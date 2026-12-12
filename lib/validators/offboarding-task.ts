import { z } from "zod";

import { TASK_STATUSES } from "@/lib/hr/employee-card";

export const updateOffboardingTaskSchema = z.object({
  taskId: z.string().trim().min(1),
  status: z.enum(TASK_STATUSES),
});

export type UpdateOffboardingTaskInput = z.infer<
  typeof updateOffboardingTaskSchema
>;

export function parseUpdateOffboardingTask(input: unknown):
  | { ok: true; data: UpdateOffboardingTaskInput }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const parsed = updateOffboardingTaskSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field !== "string") {
        continue;
      }
      const messages = fieldErrors[field] ?? [];
      if (!messages.includes(issue.message)) {
        messages.push(issue.message);
      }
      fieldErrors[field] = messages;
    }
    return { ok: false, fieldErrors };
  }

  return { ok: true, data: parsed.data };
}
