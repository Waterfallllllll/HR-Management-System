import {
  employeeCardHref,
  isTaskOverdue,
  requiredProgressLabel,
  requiredTaskCounts,
  type OnboardingTaskView,
  type TaskStatus,
} from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";

/** Сколько незакрытых задач показывает карточка очереди. */
export const ONBOARDING_QUEUE_TASK_PREVIEW = 2;

export type OnboardingQueueTask = Pick<
  OnboardingTaskView,
  "id" | "sortOrder" | "title" | "required" | "status" | "dueDate"
>;

export type OnboardingQueuePerson = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  departmentName: string;
  startDate: string;
  status: EmployeeStatus;
  tasks: readonly OnboardingQueueTask[];
};

export type OnboardingQueueTaskPreview = {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string;
  overdue: boolean;
};

export type OnboardingQueueCard = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  departmentName: string;
  startDate: string;
  href: string;
  requiredDone: number;
  requiredTotal: number;
  progressLabel: string;
  readyToActivate: boolean;
  upcomingTasks: OnboardingQueueTaskPreview[];
};

function isOpenTask(status: TaskStatus): boolean {
  return status === "TODO" || status === "IN_PROGRESS";
}

export function isReadyToActivate(
  tasks: readonly Pick<OnboardingQueueTask, "required" | "status">[],
): boolean {
  return tasks.every((task) => !task.required || task.status === "DONE");
}

export function compareOnboardingQueue(
  left: Pick<OnboardingQueuePerson, "startDate" | "lastName" | "firstName">,
  right: Pick<OnboardingQueuePerson, "startDate" | "lastName" | "firstName">,
): number {
  if (left.startDate !== right.startDate) {
    return left.startDate < right.startDate ? -1 : 1;
  }

  const byLastName = left.lastName.localeCompare(right.lastName, "en", {
    sensitivity: "base",
  });

  if (byLastName !== 0) {
    return byLastName;
  }

  return left.firstName.localeCompare(right.firstName, "en", {
    sensitivity: "base",
  });
}

function compareOpenTasks(
  left: OnboardingQueueTask,
  right: OnboardingQueueTask,
): number {
  if (left.dueDate !== right.dueDate) {
    return left.dueDate < right.dueDate ? -1 : 1;
  }

  return left.sortOrder - right.sortOrder;
}

export function nearestOpenTasks(
  tasks: readonly OnboardingQueueTask[],
  today: string,
  limit = ONBOARDING_QUEUE_TASK_PREVIEW,
): OnboardingQueueTaskPreview[] {
  return tasks
    .filter((task) => isOpenTask(task.status))
    .sort(compareOpenTasks)
    .slice(0, limit)
    .map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      dueDate: task.dueDate,
      overdue: isTaskOverdue(task, today),
    }));
}

export function buildOnboardingQueue(
  people: readonly OnboardingQueuePerson[],
  today: string,
): OnboardingQueueCard[] {
  return people
    .filter((person) => person.status === "ONBOARDING")
    .sort(compareOnboardingQueue)
    .map((person) => {
      const progress = requiredTaskCounts(person.tasks);

      return {
        id: person.id,
        firstName: person.firstName,
        lastName: person.lastName,
        jobTitle: person.jobTitle,
        departmentName: person.departmentName,
        startDate: person.startDate,
        href: employeeCardHref(person.id, "onboarding"),
        requiredDone: progress.done,
        requiredTotal: progress.total,
        progressLabel: requiredProgressLabel(progress.done, progress.total),
        readyToActivate: isReadyToActivate(person.tasks),
        upcomingTasks: nearestOpenTasks(person.tasks, today),
      };
    });
}

/** Пока нет схемы Prisma, открытых оформлений в базе нет. */
export async function listOnboarding(
  today: string,
): Promise<OnboardingQueueCard[]> {
  const people: OnboardingQueuePerson[] = [];
  return buildOnboardingQueue(people, today);
}
