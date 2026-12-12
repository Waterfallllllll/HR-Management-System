import { Resend } from "resend";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { LeaveType } from "@/lib/hr/employee-card";
import {
  NOTIFICATION_SUBJECT,
  activationEmailBody,
  leaveApprovedEmailBody,
  leaveRejectedEmailBody,
  offboardingCompletedEmailBody,
} from "@/lib/hr/notification-copy";

const DEFAULT_FROM = "Northwind HR <hr@northwind.example>";

function fromAddress(): string {
  const configured = process.env.HR_FROM_EMAIL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_FROM;
}

export async function queueEmployeeActivated(
  tx: Prisma.TransactionClient,
  input: {
    employeeId: string;
    email: string;
    startDate: string;
  },
): Promise<{ id: string }> {
  return tx.notification.create({
    data: {
      type: "EMPLOYEE_ACTIVATED",
      status: "PENDING",
      toEmail: input.email,
      subject: NOTIFICATION_SUBJECT.EMPLOYEE_ACTIVATED,
      body: activationEmailBody(input.startDate),
      employeeId: input.employeeId,
      relatedType: "Employee",
      relatedId: input.employeeId,
    },
    select: { id: true },
  });
}

export async function queueLeaveApproved(
  tx: Prisma.TransactionClient,
  input: {
    leaveRequestId: string;
    employeeId: string;
    email: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    countedDays: number;
  },
): Promise<{ id: string }> {
  return tx.notification.create({
    data: {
      type: "LEAVE_APPROVED",
      status: "PENDING",
      toEmail: input.email,
      subject: NOTIFICATION_SUBJECT.LEAVE_APPROVED,
      body: leaveApprovedEmailBody(
        input.type,
        input.startDate,
        input.endDate,
        input.countedDays,
      ),
      employeeId: input.employeeId,
      relatedType: "LeaveRequest",
      relatedId: input.leaveRequestId,
    },
    select: { id: true },
  });
}

export async function queueLeaveRejected(
  tx: Prisma.TransactionClient,
  input: {
    leaveRequestId: string;
    employeeId: string;
    email: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  },
): Promise<{ id: string }> {
  return tx.notification.create({
    data: {
      type: "LEAVE_REJECTED",
      status: "PENDING",
      toEmail: input.email,
      subject: NOTIFICATION_SUBJECT.LEAVE_REJECTED,
      body: leaveRejectedEmailBody(
        input.type,
        input.startDate,
        input.endDate,
        input.reason,
      ),
      employeeId: input.employeeId,
      relatedType: "LeaveRequest",
      relatedId: input.leaveRequestId,
    },
    select: { id: true },
  });
}

export async function queueOffboardingCompleted(
  tx: Prisma.TransactionClient,
  input: {
    offboardingId: string;
    employeeId: string;
    email: string;
    terminationDate: string;
  },
): Promise<{ id: string }> {
  return tx.notification.create({
    data: {
      type: "OFFBOARDING_COMPLETED",
      status: "PENDING",
      toEmail: input.email,
      subject: NOTIFICATION_SUBJECT.OFFBOARDING_COMPLETED,
      body: offboardingCompletedEmailBody(input.terminationDate),
      employeeId: input.employeeId,
      relatedType: "OffboardingRecord",
      relatedId: input.offboardingId,
    },
    select: { id: true },
  });
}

/**
 * Отправка после коммита. Пустой ключ — `SKIPPED`, без отката операции.
 * Исключение Resend наружу не пробрасывается.
 */
export async function deliverNotification(notificationId: string): Promise<void> {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: {
        id: true,
        status: true,
        toEmail: true,
        subject: true,
        body: true,
      },
    });

    if (!notification || notification.status !== "PENDING") {
      return;
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: "SKIPPED", sentAt: new Date(), error: null },
      });
      return;
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: fromAddress(),
      to: notification.toEmail,
      subject: notification.subject,
      text: notification.body,
    });

    if (error) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: "FAILED",
          error: error.message.slice(0, 500),
        },
      });
      return;
    }

    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: "SENT", sentAt: new Date(), error: null },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message.slice(0, 500) : "Send failed.";

    try {
      await prisma.notification.update({
        where: { id: notificationId },
        data: { status: "FAILED", error: message },
      });
    } catch {
      // Статус письма не должен ронять уже сохранённую HR-операцию.
    }
  }
}
