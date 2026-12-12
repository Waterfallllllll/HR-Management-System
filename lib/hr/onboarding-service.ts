import { prisma } from "@/lib/db/prisma";
import { writeAuditLog } from "@/lib/hr/audit";
import { isoFromDate } from "@/lib/hr/calendar-date";
import type { TaskStatus } from "@/lib/hr/employee-card";
import { hrError } from "@/lib/hr/errors";
import {
  deliverNotification,
  queueEmployeeActivated,
} from "@/lib/hr/notifications";
import {
  buildOnboardingQueue,
  type OnboardingQueueCard,
  type OnboardingQueuePerson,
  type OnboardingTaskResult,
} from "@/lib/hr/onboarding";
import {
  completeOnboardingGuard,
  onboardingTaskTransitionError,
} from "@/lib/hr/onboarding-transitions";
import { HrServiceError } from "@/lib/hr/service-error";

export async function listOnboarding(
  today: string,
): Promise<OnboardingQueueCard[]> {
  const rows = await prisma.employee.findMany({
    where: { status: "ONBOARDING" },
    include: {
      department: { select: { name: true } },
      onboardingTasks: {
        select: {
          id: true,
          sortOrder: true,
          title: true,
          required: true,
          status: true,
          dueDate: true,
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  const people: OnboardingQueuePerson[] = rows.map((row) => ({
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    jobTitle: row.jobTitle,
    departmentName: row.department.name,
    startDate: isoFromDate(row.startDate),
    status: row.status,
    tasks: row.onboardingTasks.map((task) => ({
      id: task.id,
      sortOrder: task.sortOrder,
      title: task.title,
      required: task.required,
      status: task.status,
      dueDate: isoFromDate(task.dueDate),
    })),
  }));

  return buildOnboardingQueue(people, today);
}

export async function updateOnboardingTask(input: {
  actorId: string;
  taskId: string;
  status: TaskStatus;
}): Promise<OnboardingTaskResult> {
  const task = await prisma.onboardingTask.findUnique({
    where: { id: input.taskId },
    include: {
      employee: {
        select: {
          id: true,
          status: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  if (!task) {
    throw new HrServiceError(hrError.NOT_FOUND);
  }

  if (task.employee.status !== "ONBOARDING") {
    throw new HrServiceError(hrError.INVALID_STATUS);
  }

  const transitionError = onboardingTaskTransitionError(
    task.status,
    input.status,
    task.required,
  );

  if (transitionError) {
    throw new HrServiceError(transitionError);
  }

  const completed = input.status === "DONE";

  await prisma.$transaction(async (tx) => {
    await tx.onboardingTask.update({
      where: { id: task.id },
      data: {
        status: input.status,
        completedAt: completed ? new Date() : null,
        completedById: completed ? input.actorId : null,
      },
    });

    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "UPDATE_ONBOARDING_TASK",
      entityType: "Employee",
      entityId: task.employee.id,
      summary: `Updated onboarding task "${task.title}" to ${input.status}.`,
      metadata: {
        taskId: task.id,
        templateKey: task.templateKey,
        previousStatus: task.status,
        status: input.status,
      },
    });
  });

  return {
    id: task.id,
    status: input.status,
    employeeId: task.employee.id,
  };
}

export async function completeOnboarding(input: {
  actorId: string;
  employeeId: string;
}): Promise<{ id: string; status: "ACTIVE"; emailSent: boolean }> {
  const employee = await prisma.employee.findUnique({
    where: { id: input.employeeId },
    select: {
      id: true,
      status: true,
      email: true,
      firstName: true,
      lastName: true,
      startDate: true,
      onboardingTasks: {
        select: { required: true, status: true },
      },
    },
  });

  if (!employee) {
    throw new HrServiceError(hrError.NOT_FOUND);
  }

  const guard = completeOnboardingGuard(
    employee.status,
    employee.onboardingTasks,
  );

  if (guard) {
    throw new HrServiceError(guard);
  }

  const startDate = isoFromDate(employee.startDate);
  const name = `${employee.firstName} ${employee.lastName}`;

  const notification = await prisma.$transaction(async (tx) => {
    await tx.employee.update({
      where: { id: employee.id },
      data: { status: "ACTIVE" },
    });

    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "ACTIVATE_EMPLOYEE",
      entityType: "Employee",
      entityId: employee.id,
      summary: `Finished onboarding for ${name}.`,
    });

    return queueEmployeeActivated(tx, {
      employeeId: employee.id,
      email: employee.email,
      startDate,
    });
  });

  const delivery = await deliverNotification(notification.id);

  return {
    id: employee.id,
    status: "ACTIVE",
    emailSent: delivery.status === "SENT",
  };
}
