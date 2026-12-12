import { addIsoDays } from "@/lib/hr/dates";
import { countLeaveDays } from "@/lib/hr/leave-days";
import {
  findLeaveBalanceMismatches,
  formatBalanceMismatches,
} from "@/lib/hr/leave-balance-invariant";
import {
  NOTIFICATION_SUBJECT,
  activationEmailBody,
  leaveApprovedEmailBody,
  leaveRejectedEmailBody,
  offboardingCompletedEmailBody,
} from "@/lib/hr/notification-copy";
import { ANNUAL_ENTITLED_DAYS, companyHolidayDates } from "@/lib/hr/policy";
import type { LeaveType } from "@/lib/hr/employee-card";

/**
 * Демо-набор раздела 15. Дата «сегодня» для описания future-leave
 * зафиксирована: у Феликса одна будущая одобренная заявка, у Айлы ноль.
 */
export const DEMO_AS_OF = "2026-12-12";

export const DEFAULT_DEMO_HR_EMAIL = "kira.sokolova@northwind.example";
export const DEMO_HR_NAME = "Kira Sokolova";

export const DEMO_DEPARTMENTS = [
  { name: "Engineering", code: "ENG" },
  { name: "Product", code: "PRD" },
  { name: "Design", code: "DES" },
  { name: "Sales", code: "SAL" },
  { name: "Finance", code: "FIN" },
  { name: "People", code: "PPL" },
] as const;

export type DemoDepartmentCode = (typeof DEMO_DEPARTMENTS)[number]["code"];

export type DemoEmployeeStatus =
  | "ONBOARDING"
  | "ACTIVE"
  | "OFFBOARDING"
  | "TERMINATED";

export type DemoEmployee = {
  email: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  departmentCode: DemoDepartmentCode;
  salary: string;
  phone: string;
  startDate: string;
  status: DemoEmployeeStatus;
  terminationDate: string | null;
  createdAt: string;
};

export const DEMO_EMPLOYEES: readonly DemoEmployee[] = [
  {
    email: "elena.varga@northwind.example",
    firstName: "Елена",
    lastName: "Варга",
    jobTitle: "Руководитель разработки",
    departmentCode: "ENG",
    salary: "145000.00",
    phone: "+1-555-0101",
    startDate: "2024-03-01",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2024-03-01T09:00:00.000Z",
  },
  {
    email: "jonah.hale@northwind.example",
    firstName: "Джон",
    lastName: "Хейл",
    jobTitle: "Старший фронтенд-инженер",
    departmentCode: "ENG",
    salary: "128000.00",
    phone: "+1-555-0102",
    startDate: "2024-06-15",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2024-06-15T09:00:00.000Z",
  },
  {
    email: "priya.nandakumar@northwind.example",
    firstName: "Прия",
    lastName: "Нандакумар",
    jobTitle: "Бэкенд-инженер",
    departmentCode: "ENG",
    salary: "122000.00",
    phone: "+1-555-0103",
    startDate: "2025-01-20",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2025-01-20T09:00:00.000Z",
  },
  {
    email: "mateo.alvarez@northwind.example",
    firstName: "Матео",
    lastName: "Альварес",
    jobTitle: "Менеджер продукта",
    departmentCode: "PRD",
    salary: "132000.00",
    phone: "+1-555-0104",
    startDate: "2023-11-01",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2023-11-01T09:00:00.000Z",
  },
  {
    email: "sofia.berg@northwind.example",
    firstName: "София",
    lastName: "Берг",
    jobTitle: "Продуктовый дизайнер",
    departmentCode: "DES",
    salary: "110000.00",
    phone: "+1-555-0105",
    startDate: "2025-04-07",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2025-04-07T09:00:00.000Z",
  },
  {
    email: "liam.okonkwo@northwind.example",
    firstName: "Лиам",
    lastName: "Оконкво",
    jobTitle: "Менеджер по продажам",
    departmentCode: "SAL",
    salary: "98000.00",
    phone: "+1-555-0106",
    startDate: "2024-09-01",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2024-09-01T09:00:00.000Z",
  },
  {
    email: "hannah.vogel@northwind.example",
    firstName: "Ханна",
    lastName: "Фогель",
    jobTitle: "Финансовый партнёр",
    departmentCode: "FIN",
    salary: "115000.00",
    phone: "+1-555-0107",
    startDate: "2022-08-15",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2022-08-15T09:00:00.000Z",
  },
  {
    email: "noah.kim@northwind.example",
    firstName: "Ноа",
    lastName: "Ким",
    jobTitle: "Аналитик данных",
    departmentCode: "FIN",
    salary: "104000.00",
    phone: "+1-555-0108",
    startDate: "2025-02-10",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2025-02-10T09:00:00.000Z",
  },
  {
    email: "amira.haddad@northwind.example",
    firstName: "Амира",
    lastName: "Хаддад",
    jobTitle: "HR-партнёр",
    departmentCode: "PPL",
    salary: "108000.00",
    phone: "+1-555-0109",
    startDate: "2023-05-12",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2023-05-12T09:00:00.000Z",
  },
  {
    email: "oliver.grant@northwind.example",
    firstName: "Оливер",
    lastName: "Грант",
    jobTitle: "Инженер по качеству",
    departmentCode: "ENG",
    salary: "99000.00",
    phone: "+1-555-0110",
    startDate: "2025-09-01",
    status: "ACTIVE",
    terminationDate: null,
    createdAt: "2025-09-01T09:00:00.000Z",
  },
  {
    email: "chloe.dubois@northwind.example",
    firstName: "Хлоя",
    lastName: "Дюбуа",
    jobTitle: "Инженер поддержки",
    departmentCode: "ENG",
    salary: "86000.00",
    phone: "+1-555-0111",
    startDate: "2026-12-15",
    status: "ONBOARDING",
    terminationDate: null,
    createdAt: "2026-12-05T10:00:00.000Z",
  },
  {
    email: "kenji.sato@northwind.example",
    firstName: "Кендзи",
    lastName: "Сато",
    jobTitle: "Продуктовый дизайнер",
    departmentCode: "DES",
    salary: "105000.00",
    phone: "+1-555-0112",
    startDate: "2026-12-28",
    status: "ONBOARDING",
    terminationDate: null,
    createdAt: "2026-12-11T10:00:00.000Z",
  },
  {
    email: "nora.petrov@northwind.example",
    firstName: "Нора",
    lastName: "Петрова",
    jobTitle: "Менеджер по продажам",
    departmentCode: "SAL",
    salary: "92000.00",
    phone: "+1-555-0113",
    startDate: "2027-01-11",
    status: "ONBOARDING",
    terminationDate: null,
    createdAt: "2026-12-11T16:00:00.000Z",
  },
  {
    email: "felix.moreau@northwind.example",
    firstName: "Феликс",
    lastName: "Моро",
    jobTitle: "Бэкенд-инженер",
    departmentCode: "ENG",
    salary: "119000.00",
    phone: "+1-555-0114",
    startDate: "2024-01-08",
    status: "OFFBOARDING",
    terminationDate: null,
    createdAt: "2024-01-08T09:00:00.000Z",
  },
  {
    email: "isla.bennett@northwind.example",
    firstName: "Айла",
    lastName: "Беннетт",
    jobTitle: "Менеджер продукта",
    departmentCode: "PRD",
    salary: "130000.00",
    phone: "+1-555-0115",
    startDate: "2023-02-01",
    status: "OFFBOARDING",
    terminationDate: null,
    createdAt: "2023-02-01T09:00:00.000Z",
  },
  {
    email: "victor.lang@northwind.example",
    firstName: "Виктор",
    lastName: "Лэнг",
    jobTitle: "Менеджер по продажам",
    departmentCode: "SAL",
    salary: "90000.00",
    phone: "+1-555-0116",
    startDate: "2024-04-01",
    status: "TERMINATED",
    terminationDate: "2026-11-15",
    createdAt: "2024-04-01T09:00:00.000Z",
  },
];

export type DemoBalance = {
  email: string;
  year: number;
  usedDays: number;
};

/** Где года нет в списке, строка остатка не создаётся. adjustmentDays везде 0. */
export const DEMO_BALANCES: readonly DemoBalance[] = [
  { email: "elena.varga@northwind.example", year: 2026, usedDays: 5 },
  { email: "jonah.hale@northwind.example", year: 2026, usedDays: 8 },
  { email: "priya.nandakumar@northwind.example", year: 2026, usedDays: 5 },
  { email: "priya.nandakumar@northwind.example", year: 2027, usedDays: 5 },
  { email: "mateo.alvarez@northwind.example", year: 2026, usedDays: 10 },
  { email: "sofia.berg@northwind.example", year: 2026, usedDays: 4 },
  { email: "sofia.berg@northwind.example", year: 2027, usedDays: 0 },
  { email: "liam.okonkwo@northwind.example", year: 2026, usedDays: 5 },
  { email: "hannah.vogel@northwind.example", year: 2026, usedDays: 20 },
  { email: "noah.kim@northwind.example", year: 2026, usedDays: 4 },
  { email: "amira.haddad@northwind.example", year: 2026, usedDays: 11 },
  { email: "oliver.grant@northwind.example", year: 2026, usedDays: 0 },
  { email: "chloe.dubois@northwind.example", year: 2026, usedDays: 0 },
  { email: "kenji.sato@northwind.example", year: 2026, usedDays: 0 },
  { email: "nora.petrov@northwind.example", year: 2027, usedDays: 0 },
  { email: "felix.moreau@northwind.example", year: 2026, usedDays: 5 },
  { email: "felix.moreau@northwind.example", year: 2027, usedDays: 5 },
  { email: "isla.bennett@northwind.example", year: 2026, usedDays: 8 },
  { email: "victor.lang@northwind.example", year: 2026, usedDays: 5 },
];

export type DemoLeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type DemoLeave = {
  email: string;
  type: LeaveType;
  status: DemoLeaveStatus;
  startDate: string;
  endDate: string;
  countedDays: number;
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
};

export const DEMO_LEAVES: readonly DemoLeave[] = [
  {
    email: "jonah.hale@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-08-03",
    endDate: "2026-08-03",
    countedDays: 1,
    decisionNote: null,
    createdAt: "2026-07-20T09:00:00.000Z",
    decidedAt: "2026-07-28T14:00:00.000Z",
  },
  {
    email: "jonah.hale@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-12-21",
    endDate: "2026-12-30",
    countedDays: 7,
    decisionNote: null,
    createdAt: "2026-11-20T09:00:00.000Z",
    decidedAt: "2026-12-01T14:00:00.000Z",
  },
  {
    email: "elena.varga@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-07-06",
    endDate: "2026-07-10",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-06-20T09:00:00.000Z",
    decidedAt: "2026-06-28T14:00:00.000Z",
  },
  {
    email: "elena.varga@northwind.example",
    type: "ANNUAL",
    status: "PENDING",
    startDate: "2026-12-28",
    endDate: "2026-12-30",
    countedDays: 3,
    decisionNote: null,
    createdAt: "2026-12-11T09:00:00.000Z",
    decidedAt: null,
  },
  {
    email: "elena.varga@northwind.example",
    type: "ANNUAL",
    status: "CANCELLED",
    startDate: "2026-05-18",
    endDate: "2026-05-18",
    countedDays: 1,
    decisionNote: null,
    createdAt: "2026-05-01T09:00:00.000Z",
    decidedAt: "2026-05-10T14:00:00.000Z",
  },
  {
    email: "priya.nandakumar@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-09-14",
    endDate: "2026-09-18",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-08-20T09:00:00.000Z",
    decidedAt: "2026-09-01T14:00:00.000Z",
  },
  {
    email: "priya.nandakumar@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2027-01-04",
    endDate: "2027-01-08",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-11-15T09:00:00.000Z",
    decidedAt: "2026-12-02T14:00:00.000Z",
  },
  {
    email: "mateo.alvarez@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-03-02",
    endDate: "2026-03-13",
    countedDays: 10,
    decisionNote: null,
    createdAt: "2026-02-10T09:00:00.000Z",
    decidedAt: "2026-02-20T14:00:00.000Z",
  },
  {
    email: "sofia.berg@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-10-05",
    endDate: "2026-10-08",
    countedDays: 4,
    decisionNote: null,
    createdAt: "2026-09-15T09:00:00.000Z",
    decidedAt: "2026-09-28T14:00:00.000Z",
  },
  {
    email: "sofia.berg@northwind.example",
    type: "ANNUAL",
    status: "PENDING",
    startDate: "2027-01-11",
    endDate: "2027-01-15",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-12-10T09:00:00.000Z",
    decidedAt: null,
  },
  {
    email: "liam.okonkwo@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-11-02",
    endDate: "2026-11-06",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-10-15T09:00:00.000Z",
    decidedAt: "2026-10-25T14:00:00.000Z",
  },
  {
    email: "hannah.vogel@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-06-01",
    endDate: "2026-06-26",
    countedDays: 20,
    decisionNote: null,
    createdAt: "2026-05-15T09:00:00.000Z",
    decidedAt: "2026-05-25T14:00:00.000Z",
  },
  {
    email: "hannah.vogel@northwind.example",
    type: "ANNUAL",
    status: "REJECTED",
    startDate: "2026-12-14",
    endDate: "2026-12-16",
    countedDays: 3,
    decisionNote: "The 2026 annual balance is used up.",
    createdAt: "2026-12-08T09:00:00.000Z",
    decidedAt: "2026-12-10T11:00:00.000Z",
  },
  {
    email: "noah.kim@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-04-06",
    endDate: "2026-04-09",
    countedDays: 4,
    decisionNote: null,
    createdAt: "2026-03-20T09:00:00.000Z",
    decidedAt: "2026-03-28T14:00:00.000Z",
  },
  {
    email: "noah.kim@northwind.example",
    type: "SICK",
    status: "APPROVED",
    startDate: "2026-12-08",
    endDate: "2026-12-09",
    countedDays: 2,
    decisionNote: null,
    createdAt: "2026-12-07T09:00:00.000Z",
    decidedAt: "2026-12-08T14:00:00.000Z",
  },
  {
    email: "amira.haddad@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-05-04",
    endDate: "2026-05-15",
    countedDays: 10,
    decisionNote: null,
    createdAt: "2026-04-20T09:00:00.000Z",
    decidedAt: "2026-04-28T14:00:00.000Z",
  },
  {
    email: "amira.haddad@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-08-10",
    endDate: "2026-08-10",
    countedDays: 1,
    decisionNote: null,
    createdAt: "2026-07-25T09:00:00.000Z",
    decidedAt: "2026-08-01T14:00:00.000Z",
  },
  {
    email: "amira.haddad@northwind.example",
    type: "ANNUAL",
    status: "REJECTED",
    startDate: "2026-12-01",
    endDate: "2026-12-02",
    countedDays: 2,
    decisionNote: "Overlaps the quarter close.",
    createdAt: "2026-11-20T09:00:00.000Z",
    decidedAt: "2026-11-28T11:00:00.000Z",
  },
  {
    email: "oliver.grant@northwind.example",
    type: "UNPAID",
    status: "PENDING",
    startDate: "2027-01-18",
    endDate: "2027-01-20",
    countedDays: 3,
    decisionNote: null,
    createdAt: "2026-12-09T09:00:00.000Z",
    decidedAt: null,
  },
  {
    email: "felix.moreau@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-02-02",
    endDate: "2026-02-06",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-01-20T09:00:00.000Z",
    decidedAt: "2026-01-28T14:00:00.000Z",
  },
  {
    email: "felix.moreau@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2027-01-04",
    endDate: "2027-01-08",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-11-01T09:00:00.000Z",
    decidedAt: "2026-11-20T14:00:00.000Z",
  },
  {
    email: "isla.bennett@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-08-10",
    endDate: "2026-08-19",
    countedDays: 8,
    decisionNote: null,
    createdAt: "2026-07-20T09:00:00.000Z",
    decidedAt: "2026-08-01T11:00:00.000Z",
  },
  {
    email: "victor.lang@northwind.example",
    type: "ANNUAL",
    status: "APPROVED",
    startDate: "2026-09-07",
    endDate: "2026-09-11",
    countedDays: 5,
    decisionNote: null,
    createdAt: "2026-08-20T09:00:00.000Z",
    decidedAt: "2026-08-28T14:00:00.000Z",
  },
];

export type DemoTaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "SKIPPED";

export type DemoOnboardingState = {
  email: string;
  tasksTouchedAt: string;
  tasks: Readonly<Record<string, DemoTaskStatus>>;
};

export const DEMO_ONBOARDING: readonly DemoOnboardingState[] = [
  {
    email: "chloe.dubois@northwind.example",
    tasksTouchedAt: "2026-12-06T12:00:00.000Z",
    tasks: {
      contract: "DONE",
      workspace: "DONE",
      equipment: "IN_PROGRESS",
      access: "TODO",
      intro: "TODO",
      buddy: "TODO",
    },
  },
  {
    email: "kenji.sato@northwind.example",
    tasksTouchedAt: "2026-12-11T10:00:00.000Z",
    tasks: {
      contract: "TODO",
      workspace: "TODO",
      equipment: "TODO",
      access: "TODO",
      intro: "TODO",
      buddy: "TODO",
    },
  },
  {
    email: "nora.petrov@northwind.example",
    tasksTouchedAt: "2026-12-11T17:00:00.000Z",
    tasks: {
      contract: "DONE",
      workspace: "DONE",
      equipment: "DONE",
      access: "DONE",
      intro: "TODO",
      buddy: "SKIPPED",
    },
  },
];

export type DemoOffboardingReason = "RESIGNATION" | "MUTUAL";

export type DemoOffboarding = {
  email: string;
  status: "IN_PROGRESS" | "COMPLETED";
  terminationDate: string;
  reason: DemoOffboardingReason;
  previousEmployeeStatus: "ACTIVE";
  createdAt: string;
  completedAt: string | null;
  tasksTouchedAt: string;
  tasks: Readonly<Record<string, DemoTaskStatus>>;
};

export const DEMO_OFFBOARDING: readonly DemoOffboarding[] = [
  {
    email: "felix.moreau@northwind.example",
    status: "IN_PROGRESS",
    terminationDate: "2026-12-31",
    reason: "RESIGNATION",
    previousEmployeeStatus: "ACTIVE",
    createdAt: "2026-12-08T10:00:00.000Z",
    completedAt: null,
    tasksTouchedAt: "2026-12-08T18:00:00.000Z",
    tasks: {
      "equipment-return": "DONE",
      handover: "DONE",
      "revoke-access": "TODO",
      documents: "TODO",
      "future-leave": "TODO",
      "exit-interview": "TODO",
    },
  },
  {
    email: "isla.bennett@northwind.example",
    status: "IN_PROGRESS",
    terminationDate: "2026-12-19",
    reason: "MUTUAL",
    previousEmployeeStatus: "ACTIVE",
    createdAt: "2026-12-09T10:00:00.000Z",
    completedAt: null,
    tasksTouchedAt: "2026-12-10T15:00:00.000Z",
    tasks: {
      "equipment-return": "DONE",
      handover: "DONE",
      "revoke-access": "DONE",
      documents: "DONE",
      "future-leave": "DONE",
      "exit-interview": "TODO",
    },
  },
  {
    email: "victor.lang@northwind.example",
    status: "COMPLETED",
    terminationDate: "2026-11-15",
    reason: "RESIGNATION",
    previousEmployeeStatus: "ACTIVE",
    createdAt: "2026-11-10T15:00:00.000Z",
    completedAt: "2026-11-15T16:00:00.000Z",
    tasksTouchedAt: "2026-11-15T15:00:00.000Z",
    tasks: {
      "equipment-return": "DONE",
      handover: "DONE",
      "revoke-access": "DONE",
      documents: "DONE",
      "future-leave": "DONE",
      "exit-interview": "TODO",
    },
  },
];

export type DemoAuditAction =
  | "CREATE_EMPLOYEE"
  | "ACTIVATE_EMPLOYEE"
  | "APPROVE_LEAVE"
  | "REJECT_LEAVE"
  | "CANCEL_LEAVE"
  | "CREATE_OFFBOARDING"
  | "COMPLETE_OFFBOARDING";

export type DemoAuditEntry = {
  createdAt: string;
  action: DemoAuditAction;
  summary: string;
  email: string;
  leaveStart?: string;
  leaveEnd?: string;
  leaveStatus?: DemoLeaveStatus;
  metadata: Readonly<Record<string, string>>;
};

export const DEMO_AUDIT: readonly DemoAuditEntry[] = [
  {
    createdAt: "2024-03-01T09:00:00.000Z",
    action: "CREATE_EMPLOYEE",
    summary: "Created employee Елена Варга.",
    email: "elena.varga@northwind.example",
    metadata: { status: "ONBOARDING" },
  },
  {
    createdAt: "2024-03-04T15:00:00.000Z",
    action: "ACTIVATE_EMPLOYEE",
    summary: "Finished onboarding for Елена Варга.",
    email: "elena.varga@northwind.example",
    metadata: { status: "ACTIVE" },
  },
  {
    createdAt: "2024-06-15T09:00:00.000Z",
    action: "CREATE_EMPLOYEE",
    summary: "Created employee Джон Хейл.",
    email: "jonah.hale@northwind.example",
    metadata: { status: "ONBOARDING" },
  },
  {
    createdAt: "2025-01-20T09:00:00.000Z",
    action: "CREATE_EMPLOYEE",
    summary: "Created employee Прия Нандакумар.",
    email: "priya.nandakumar@northwind.example",
    metadata: { status: "ONBOARDING" },
  },
  {
    createdAt: "2026-02-20T14:00:00.000Z",
    action: "APPROVE_LEAVE",
    summary: "Approved annual leave for Матео Альварес, 2026-03-02 to 2026-03-13.",
    email: "mateo.alvarez@northwind.example",
    leaveStart: "2026-03-02",
    leaveEnd: "2026-03-13",
    leaveStatus: "APPROVED",
    metadata: { status: "APPROVED" },
  },
  {
    createdAt: "2026-05-10T14:00:00.000Z",
    action: "CANCEL_LEAVE",
    summary: "Cancelled annual leave for Елена Варга, 2026-05-18.",
    email: "elena.varga@northwind.example",
    leaveStart: "2026-05-18",
    leaveEnd: "2026-05-18",
    leaveStatus: "CANCELLED",
    metadata: { status: "CANCELLED" },
  },
  {
    createdAt: "2026-05-25T14:00:00.000Z",
    action: "APPROVE_LEAVE",
    summary: "Approved annual leave for Ханна Фогель, 2026-06-01 to 2026-06-26.",
    email: "hannah.vogel@northwind.example",
    leaveStart: "2026-06-01",
    leaveEnd: "2026-06-26",
    leaveStatus: "APPROVED",
    metadata: { status: "APPROVED" },
  },
  {
    createdAt: "2026-07-28T14:00:00.000Z",
    action: "APPROVE_LEAVE",
    summary: "Approved annual leave for Джон Хейл, 2026-08-03.",
    email: "jonah.hale@northwind.example",
    leaveStart: "2026-08-03",
    leaveEnd: "2026-08-03",
    leaveStatus: "APPROVED",
    metadata: { status: "APPROVED" },
  },
  {
    createdAt: "2026-11-10T15:00:00.000Z",
    action: "CREATE_OFFBOARDING",
    summary: "Started offboarding for Виктор Лэнг.",
    email: "victor.lang@northwind.example",
    metadata: { status: "OFFBOARDING" },
  },
  {
    createdAt: "2026-11-15T16:00:00.000Z",
    action: "COMPLETE_OFFBOARDING",
    summary: "Completed offboarding for Виктор Лэнг.",
    email: "victor.lang@northwind.example",
    metadata: { status: "TERMINATED", terminationDate: "2026-11-15" },
  },
  {
    createdAt: "2026-11-28T11:00:00.000Z",
    action: "REJECT_LEAVE",
    summary: "Rejected annual leave for Амира Хаддад, 2026-12-01 to 2026-12-02.",
    email: "amira.haddad@northwind.example",
    leaveStart: "2026-12-01",
    leaveEnd: "2026-12-02",
    leaveStatus: "REJECTED",
    metadata: { status: "REJECTED" },
  },
  {
    createdAt: "2026-12-01T14:00:00.000Z",
    action: "APPROVE_LEAVE",
    summary: "Approved annual leave for Джон Хейл, 2026-12-21 to 2026-12-30.",
    email: "jonah.hale@northwind.example",
    leaveStart: "2026-12-21",
    leaveEnd: "2026-12-30",
    leaveStatus: "APPROVED",
    metadata: { status: "APPROVED" },
  },
  {
    createdAt: "2026-12-05T10:00:00.000Z",
    action: "CREATE_EMPLOYEE",
    summary: "Created employee Хлоя Дюбуа.",
    email: "chloe.dubois@northwind.example",
    metadata: { status: "ONBOARDING" },
  },
  {
    createdAt: "2026-12-08T10:00:00.000Z",
    action: "CREATE_OFFBOARDING",
    summary: "Started offboarding for Феликс Моро.",
    email: "felix.moreau@northwind.example",
    metadata: { status: "OFFBOARDING" },
  },
  {
    createdAt: "2026-12-09T10:00:00.000Z",
    action: "CREATE_OFFBOARDING",
    summary: "Started offboarding for Айла Беннетт.",
    email: "isla.bennett@northwind.example",
    metadata: { status: "OFFBOARDING" },
  },
  {
    createdAt: "2026-12-10T11:00:00.000Z",
    action: "REJECT_LEAVE",
    summary: "Rejected annual leave for Ханна Фогель, 2026-12-14 to 2026-12-16.",
    email: "hannah.vogel@northwind.example",
    leaveStart: "2026-12-14",
    leaveEnd: "2026-12-16",
    leaveStatus: "REJECTED",
    metadata: { status: "REJECTED" },
  },
  {
    createdAt: "2026-12-11T10:00:00.000Z",
    action: "CREATE_EMPLOYEE",
    summary: "Created employee Кендзи Сато.",
    email: "kenji.sato@northwind.example",
    metadata: { status: "ONBOARDING" },
  },
  {
    createdAt: "2026-12-11T16:00:00.000Z",
    action: "CREATE_EMPLOYEE",
    summary: "Created employee Нора Петрова.",
    email: "nora.petrov@northwind.example",
    metadata: { status: "ONBOARDING" },
  },
];

export type DemoNotificationType =
  | "EMPLOYEE_ACTIVATED"
  | "LEAVE_APPROVED"
  | "LEAVE_REJECTED"
  | "OFFBOARDING_COMPLETED";

export type DemoNotification = {
  type: DemoNotificationType;
  subject: string;
  body: string;
  email: string;
  relatedType: "Employee" | "LeaveRequest" | "OffboardingRecord";
  leaveStart: string | null;
  leaveEnd: string | null;
  leaveStatus: DemoLeaveStatus | null;
  sentAt: string;
};

export function employeeName(employee: DemoEmployee): string {
  return `${employee.firstName} ${employee.lastName}`;
}

export function findDemoEmployee(email: string): DemoEmployee | undefined {
  return DEMO_EMPLOYEES.find((employee) => employee.email === email);
}

export function leaveYear(startDate: string): number {
  return Number(startDate.slice(0, 4));
}

export function countFutureApprovedLeave(
  email: string,
  asOf = DEMO_AS_OF,
): number {
  return DEMO_LEAVES.filter(
    (leave) =>
      leave.email === email &&
      leave.status === "APPROVED" &&
      leave.startDate >= asOf,
  ).length;
}

export function auditEntityType(
  action: DemoAuditAction,
): "Employee" | "LeaveRequest" | "OffboardingRecord" {
  switch (action) {
    case "CREATE_EMPLOYEE":
    case "ACTIVATE_EMPLOYEE":
      return "Employee";
    case "APPROVE_LEAVE":
    case "REJECT_LEAVE":
    case "CANCEL_LEAVE":
      return "LeaveRequest";
    case "CREATE_OFFBOARDING":
    case "COMPLETE_OFFBOARDING":
      return "OffboardingRecord";
  }
}

export function findDemoLeave(
  email: string,
  startDate: string,
  endDate: string,
  status: DemoLeaveStatus,
): DemoLeave | undefined {
  return DEMO_LEAVES.find(
    (leave) =>
      leave.email === email &&
      leave.startDate === startDate &&
      leave.endDate === endDate &&
      leave.status === status,
  );
}

export function buildHistoricalNotifications(): DemoNotification[] {
  const notifications: DemoNotification[] = [];

  for (const employee of DEMO_EMPLOYEES) {
    if (employee.status === "ONBOARDING") {
      continue;
    }

    notifications.push({
      type: "EMPLOYEE_ACTIVATED",
      subject: NOTIFICATION_SUBJECT.EMPLOYEE_ACTIVATED,
      body: activationEmailBody(employee.startDate),
      email: employee.email,
      relatedType: "Employee",
      leaveStart: null,
      leaveEnd: null,
      leaveStatus: null,
      sentAt: `${addIsoDays(employee.startDate, 3)}T15:00:00.000Z`,
    });
  }

  for (const leave of DEMO_LEAVES) {
    if (leave.status === "APPROVED" && leave.decidedAt) {
      notifications.push({
        type: "LEAVE_APPROVED",
        subject: NOTIFICATION_SUBJECT.LEAVE_APPROVED,
        body: leaveApprovedEmailBody(
          leave.type,
          leave.startDate,
          leave.endDate,
          leave.countedDays,
        ),
        email: leave.email,
        relatedType: "LeaveRequest",
        leaveStart: leave.startDate,
        leaveEnd: leave.endDate,
        leaveStatus: leave.status,
        sentAt: leave.decidedAt,
      });
    }

    if (leave.status === "REJECTED" && leave.decidedAt && leave.decisionNote) {
      notifications.push({
        type: "LEAVE_REJECTED",
        subject: NOTIFICATION_SUBJECT.LEAVE_REJECTED,
        body: leaveRejectedEmailBody(
          leave.type,
          leave.startDate,
          leave.endDate,
          leave.decisionNote,
        ),
        email: leave.email,
        relatedType: "LeaveRequest",
        leaveStart: leave.startDate,
        leaveEnd: leave.endDate,
        leaveStatus: leave.status,
        sentAt: leave.decidedAt,
      });
    }
  }

  for (const record of DEMO_OFFBOARDING) {
    if (record.status !== "COMPLETED" || !record.completedAt) {
      continue;
    }

    notifications.push({
      type: "OFFBOARDING_COMPLETED",
      subject: NOTIFICATION_SUBJECT.OFFBOARDING_COMPLETED,
      body: offboardingCompletedEmailBody(record.terminationDate),
      email: record.email,
      relatedType: "OffboardingRecord",
      leaveStart: null,
      leaveEnd: null,
      leaveStatus: null,
      sentAt: record.completedAt,
    });
  }

  return notifications;
}

export function assertDemoDataset(): void {
  const emails = new Set<string>();
  for (const employee of DEMO_EMPLOYEES) {
    if (emails.has(employee.email)) {
      throw new Error(`Duplicate demo employee ${employee.email}.`);
    }
    emails.add(employee.email);
    if (employee.email !== employee.email.toLowerCase()) {
      throw new Error(`Demo email must be lowercase: ${employee.email}.`);
    }
  }

  if (DEMO_EMPLOYEES.length !== 16) {
    throw new Error("Section 15 lists 16 employees.");
  }

  const balanceKeys = new Set<string>();
  for (const balance of DEMO_BALANCES) {
    if (!emails.has(balance.email)) {
      throw new Error(`Balance without employee ${balance.email}.`);
    }
    const key = `${balance.email}|${balance.year}`;
    if (balanceKeys.has(key)) {
      throw new Error(`Duplicate balance ${key}.`);
    }
    balanceKeys.add(key);
    if (balance.usedDays < 0) {
      throw new Error(`Negative used days for ${key}.`);
    }
  }

  const holidays = companyHolidayDates();
  for (const leave of DEMO_LEAVES) {
    if (!emails.has(leave.email)) {
      throw new Error(`Leave without employee ${leave.email}.`);
    }
    const counted = countLeaveDays(
      leave.startDate,
      leave.endDate,
      leave.type,
      holidays,
    );
    if (counted !== leave.countedDays) {
      throw new Error(
        `${leave.email} ${leave.startDate}..${leave.endDate} counts ${counted}, dataset says ${leave.countedDays}.`,
      );
    }
    if (leave.status === "PENDING" && leave.decidedAt) {
      throw new Error(`Pending leave has a decision: ${leave.email}.`);
    }
    if (leave.status !== "PENDING" && !leave.decidedAt) {
      throw new Error(`Decided leave has no time: ${leave.email} ${leave.startDate}.`);
    }
  }

  const mismatches = findLeaveBalanceMismatches(
    DEMO_BALANCES.map((balance) => ({
      employeeId: balance.email,
      year: balance.year,
      usedDays: balance.usedDays,
    })),
    DEMO_LEAVES.filter(
      (leave) => leave.type === "ANNUAL" && leave.status === "APPROVED",
    ).map((leave) => ({
      employeeId: leave.email,
      year: leaveYear(leave.startDate),
      countedDays: leave.countedDays,
    })),
  );
  if (mismatches.length > 0) {
    throw new Error(
      `Leave balance invariant failed.\n${formatBalanceMismatches(mismatches)}`,
    );
  }

  if (DEMO_AUDIT.length < 12) {
    throw new Error("The audit seed needs at least 12 rows.");
  }

  const demoStart = `${DEMO_AS_OF}T00:00:00.000Z`;
  for (const entry of DEMO_AUDIT) {
    if (!(entry.createdAt < demoStart)) {
      throw new Error(`Audit row is not in the past: ${entry.createdAt}.`);
    }
    if (!emails.has(entry.email)) {
      throw new Error(`Audit row without employee ${entry.email}.`);
    }
    if (auditEntityType(entry.action) === "LeaveRequest") {
      if (!entry.leaveStart || !entry.leaveEnd || !entry.leaveStatus) {
        throw new Error(`Leave audit row is incomplete: ${entry.summary}.`);
      }
      const leave = findDemoLeave(
        entry.email,
        entry.leaveStart,
        entry.leaveEnd,
        entry.leaveStatus,
      );
      if (!leave) {
        throw new Error(`Audit leave was not found: ${entry.summary}.`);
      }
    }
  }

  if (ANNUAL_ENTITLED_DAYS !== 20) {
    throw new Error("Annual entitlement must stay at 20 days.");
  }
}
