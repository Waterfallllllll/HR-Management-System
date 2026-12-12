/**
 * Копии этих шаблонов пишутся в строки задач.
 * Поздняя правка файла не меняет уже созданные задачи.
 */

export type TaskAssignee = "HR" | "IT" | "MANAGER";

export type TaskTemplate = {
  sortOrder: number;
  key: string;
  title: string;
  description: string;
  assignee: TaskAssignee;
  required: boolean;
};

export type OnboardingTemplateTask = TaskTemplate & {
  dueOffsetDays: number;
};

export const ONBOARDING_TEMPLATE: readonly OnboardingTemplateTask[] = [
  {
    sortOrder: 1,
    key: "contract",
    title: "Prepare the employment contract",
    description: "Prepare the employment contract and file it with HR.",
    assignee: "HR",
    required: true,
    dueOffsetDays: 0,
  },
  {
    sortOrder: 2,
    key: "workspace",
    title: "Add to work channels and the org chart",
    description: "Add the employee to work channels and the org chart.",
    assignee: "HR",
    required: true,
    dueOffsetDays: 0,
  },
  {
    sortOrder: 3,
    key: "equipment",
    title: "Issue equipment",
    description: "Issue the equipment this role needs.",
    assignee: "IT",
    required: true,
    dueOffsetDays: 1,
  },
  {
    sortOrder: 4,
    key: "access",
    title: "Grant access to company systems",
    description:
      "Mark this when access has been granted. The app does not create accounts.",
    assignee: "IT",
    required: true,
    dueOffsetDays: 1,
  },
  {
    sortOrder: 5,
    key: "intro",
    title: "Run the intro briefing",
    description: "Run the intro briefing with the employee.",
    assignee: "MANAGER",
    required: true,
    dueOffsetDays: 2,
  },
  {
    sortOrder: 6,
    key: "buddy",
    title: "Assign a buddy",
    description: "Assign a buddy for the first weeks.",
    assignee: "MANAGER",
    required: false,
    dueOffsetDays: 5,
  },
];

export const OFFBOARDING_TEMPLATE: readonly TaskTemplate[] = [
  {
    sortOrder: 1,
    key: "equipment-return",
    title: "Collect company equipment",
    description: "Collect company equipment from the employee.",
    assignee: "IT",
    required: true,
  },
  {
    sortOrder: 2,
    key: "handover",
    title: "Hand over responsibilities",
    description: "Hand over responsibilities to the team.",
    assignee: "MANAGER",
    required: true,
  },
  {
    sortOrder: 3,
    key: "revoke-access",
    title: "Revoke access to company systems",
    description:
      "Mark this when access has been revoked. The app does not turn anything off.",
    assignee: "IT",
    required: true,
  },
  {
    sortOrder: 4,
    key: "documents",
    title: "Prepare HR documents",
    description: "Prepare the HR documents for this departure.",
    assignee: "HR",
    required: true,
  },
  {
    sortOrder: 5,
    key: "future-leave",
    title: "Review future leave",
    description:
      "Review approved leave with a start date on or after today. The app does not cancel these requests.",
    assignee: "HR",
    required: true,
  },
  {
    sortOrder: 6,
    key: "exit-interview",
    title: "Hold an exit interview",
    description: "Hold an exit interview.",
    assignee: "HR",
    required: false,
  },
];

/** Описание future-leave дополняется числом будущих одобренных заявок. */
export function futureLeaveTaskDescription(futureApprovedCount: number): string {
  const template = OFFBOARDING_TEMPLATE.find((task) => task.key === "future-leave");
  if (!template) {
    throw new Error("Offboarding template is missing future-leave.");
  }

  if (!Number.isInteger(futureApprovedCount) || futureApprovedCount < 0) {
    throw new Error("Future leave count must be a non-negative integer.");
  }

  return `${template.description} Future approved requests: ${futureApprovedCount}.`;
}
