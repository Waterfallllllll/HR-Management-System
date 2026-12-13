import { Prisma } from "@/generated/prisma/client";
import { calendarDate, isoFromDate } from "@/lib/hr/calendar-date";

/**
 * Память транзакций для интеграционных тестов сервисов.
 * Покрывает только вызовы, которые сервисы делают в этих тестах.
 */

type Row = Record<string, unknown>;

type Where = Record<string, unknown>;

type Query = {
  where?: Where;
  select?: Where;
  include?: Where;
  data?: Row | Row[];
  orderBy?: Row | Row[];
};

type State = {
  departments: Row[];
  employees: Row[];
  holidays: Row[];
  leaveBalances: Row[];
  leaveRequests: Row[];
  onboardingTasks: Row[];
  offboardingRecords: Row[];
  offboardingTasks: Row[];
  auditLogs: Row[];
  notifications: Row[];
};

const FILTER_KEYS = new Set(["in", "not", "gte", "lte", "gt", "lt"]);

let nextId = 1;
let state: State = emptyState();

function emptyState(): State {
  return {
    departments: [],
    employees: [],
    holidays: [],
    leaveBalances: [],
    leaveRequests: [],
    onboardingTasks: [],
    offboardingRecords: [],
    offboardingTasks: [],
    auditLogs: [],
    notifications: [],
  };
}

export function resetMemory(): void {
  nextId = 1;
  state = emptyState();
}

function id(prefix: string): string {
  const value = `${prefix}-${nextId}`;
  nextId += 1;
  return value;
}

function same(left: unknown, right: unknown): boolean {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }

  return left === right;
}

function compare(left: unknown, right: unknown): number {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() - right.getTime();
  }

  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  if (typeof left === "string" && typeof right === "string") {
    if (left < right) {
      return -1;
    }
    if (left > right) {
      return 1;
    }
    return 0;
  }

  return 0;
}

function filterList(value: unknown): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error("Memory prisma expected a list filter.");
  }

  return value;
}

function isFilter(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || value instanceof Date || Array.isArray(value)) {
    return false;
  }

  return Object.keys(value).some((key) => FILTER_KEYS.has(key));
}

function matches(row: Row, where: Where | undefined): boolean {
  if (!where) {
    return true;
  }

  for (const [key, expected] of Object.entries(where)) {
    if (key === "AND" && Array.isArray(expected)) {
      if (!expected.every((part) => matches(row, part as Where))) {
        return false;
      }
      continue;
    }

    if (key.includes("_") && expected && typeof expected === "object" && !isFilter(expected)) {
      if (!matches(row, expected as Where)) {
        return false;
      }
      continue;
    }

    if (isFilter(expected)) {
      const value = row[key];
      if ("in" in expected && !filterList(expected.in).some((item) => same(value, item))) {
        return false;
      }
      if ("not" in expected && same(value, expected.not)) {
        return false;
      }
      if ("gte" in expected && compare(value, expected.gte) < 0) {
        return false;
      }
      if ("lte" in expected && compare(value, expected.lte) > 0) {
        return false;
      }
      if ("gt" in expected && compare(value, expected.gt) <= 0) {
        return false;
      }
      if ("lt" in expected && compare(value, expected.lt) >= 0) {
        return false;
      }
      continue;
    }

    if (!same(row[key], expected)) {
      return false;
    }
  }

  return true;
}

function isRelationWrite(value: unknown): value is { create: Row | Row[] } {
  return Boolean(
    value &&
      typeof value === "object" &&
      !(value instanceof Date) &&
      !Array.isArray(value) &&
      "create" in value,
  );
}

function storedValue(value: unknown): unknown {
  if (
    value &&
    typeof value === "object" &&
    !(value instanceof Date) &&
    !Array.isArray(value) &&
    typeof (value as { toFixed?: unknown }).toFixed === "function"
  ) {
    return String(value);
  }

  return value;
}

function scalars(data: Row): Row {
  const result: Row = {};

  for (const [key, value] of Object.entries(data)) {
    if (isRelationWrite(value)) {
      continue;
    }
    result[key] = storedValue(value);
  }

  return result;
}

function pick(row: Row, select: Where | undefined): Row {
  if (!select) {
    return { ...row };
  }

  const result: Row = {};
  for (const [key, spec] of Object.entries(select)) {
    if (spec === true) {
      result[key] = row[key];
    }
  }
  return result;
}

function shapeRelation(related: Row | Row[] | null, spec: unknown): unknown {
  if (Array.isArray(related)) {
    return related.map((item) =>
      spec && typeof spec === "object" && "select" in spec
        ? pick(item, spec.select as Where)
        : { ...item },
    );
  }

  if (!related) {
    return null;
  }

  if (spec && typeof spec === "object" && "select" in spec) {
    return pick(related, spec.select as Where);
  }

  return { ...related };
}

function shape(
  row: Row | undefined,
  query: Query,
  resolve: (key: string, row: Row) => Row | Row[] | null,
): Row | null {
  if (!row) {
    return null;
  }

  if (query.select) {
    const result: Row = {};
    for (const [key, spec] of Object.entries(query.select)) {
      if (spec === true) {
        result[key] = row[key];
        continue;
      }
      result[key] = shapeRelation(resolve(key, row), spec);
    }
    return result;
  }

  const result = { ...row };
  if (query.include) {
    for (const [key, spec] of Object.entries(query.include)) {
      result[key] = shapeRelation(resolve(key, row), spec);
    }
  }
  return result;
}

function sortRows(rows: Row[], orderBy: Query["orderBy"]): Row[] {
  if (!orderBy) {
    return rows;
  }

  const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((left, right) => {
    for (const spec of specs) {
      const field = Object.keys(spec)[0];
      if (!field) {
        continue;
      }
      const direction = spec[field] === "desc" ? -1 : 1;
      const compared = compare(left[field], right[field]);
      if (compared !== 0) {
        return compared * direction;
      }
    }
    return 0;
  });
}

function findOne(rows: Row[], where: Where | undefined): Row | undefined {
  return rows.find((row) => matches(row, where));
}

function applyPatch(row: Row, data: Row): void {
  for (const [key, value] of Object.entries(data)) {
    if (
      value &&
      typeof value === "object" &&
      !(value instanceof Date) &&
      !Array.isArray(value) &&
      ("increment" in value || "decrement" in value)
    ) {
      const current = row[key];
      if (typeof current !== "number") {
        throw new Error(`Memory prisma cannot change ${key}.`);
      }
      if ("increment" in value) {
        row[key] = current + Number(value.increment);
      }
      if ("decrement" in value) {
        row[key] = current - Number(value.decrement);
      }
      continue;
    }

    row[key] = storedValue(value);
  }
}

function model(
  rows: () => Row[],
  resolve: (key: string, row: Row) => Row | Row[] | null,
  createRow: (data: Row) => Row,
) {
  return {
    async findUnique(query: Query) {
      return shape(findOne(rows(), query.where), query, resolve);
    },
    async findFirst(query: Query) {
      return shape(findOne(rows(), query.where), query, resolve);
    },
    async findMany(query: Query = {}) {
      const matched = sortRows(
        rows().filter((row) => matches(row, query.where)),
        query.orderBy,
      );
      return matched.map((row) => shape(row, query, resolve) as Row);
    },
    async count(query: Query = {}) {
      return rows().filter((row) => matches(row, query.where)).length;
    },
    async create(query: Query) {
      const data = (query.data ?? {}) as Row;
      const row = createRow(data);
      return query.select ? pick(row, query.select) : { ...row };
    },
    async createMany(query: Query) {
      const data = Array.isArray(query.data) ? query.data : [];
      for (const item of data) {
        createRow(item);
      }
      return { count: data.length };
    },
    async update(query: Query) {
      const row = findOne(rows(), query.where);
      if (!row) {
        throw new Error("Memory prisma update missed a row.");
      }
      applyPatch(row, (query.data ?? {}) as Row);
      return query.select ? pick(row, query.select) : { ...row };
    },
    async updateMany(query: Query) {
      const matched = rows().filter((row) => matches(row, query.where));
      for (const row of matched) {
        applyPatch(row, (query.data ?? {}) as Row);
      }
      return { count: matched.length };
    },
    async aggregate(query: Query) {
      const matched = rows().filter((row) => matches(row, query.where));
      const total = matched.reduce((sum, row) => sum + Number(row.countedDays ?? 0), 0);
      return { _sum: { countedDays: matched.length === 0 ? null : total } };
    },
  };
}

function none(): null {
  return null;
}

function employeeRelations(key: string, row: Row): Row | Row[] | null {
  if (key === "onboardingTasks") {
    return state.onboardingTasks.filter((task) => task.employeeId === row.id);
  }
  return none();
}

function onboardingTaskRelations(key: string, row: Row): Row | Row[] | null {
  if (key === "employee") {
    return state.employees.find((employee) => employee.id === row.employeeId) ?? null;
  }
  return none();
}

function offboardingRelations(key: string, row: Row): Row | Row[] | null {
  if (key === "tasks") {
    return state.offboardingTasks.filter((task) => task.offboardingId === row.id);
  }
  if (key === "employee") {
    return state.employees.find((employee) => employee.id === row.employeeId) ?? null;
  }
  return none();
}

function leaveRequestRelations(key: string, row: Row): Row | Row[] | null {
  if (key === "employee") {
    return state.employees.find((employee) => employee.id === row.employeeId) ?? null;
  }

  return none();
}

function offboardingTaskRelations(key: string, row: Row): Row | Row[] | null {
  if (key === "offboarding") {
    return (
      state.offboardingRecords.find((record) => record.id === row.offboardingId) ?? null
    );
  }
  return none();
}

function duplicateEmail(): never {
  throw new Prisma.PrismaClientKnownRequestError(
    "Unique constraint failed on the fields: (`email`)",
    {
      code: "P2002",
      clientVersion: "test",
      meta: { modelName: "Employee", target: ["email"] },
    },
  );
}

const departments = model(
  () => state.departments,
  () => none(),
  (data) => {
    const row = { id: id("department"), ...scalars(data) };
    state.departments.push(row);
    return row;
  },
);

const employees = model(
  () => state.employees,
  employeeRelations,
  (data) => {
    const values = scalars(data);
    const email = values.email;
    if (
      typeof email === "string" &&
      state.employees.some((employee) => employee.email === email)
    ) {
      duplicateEmail();
    }
    const row = {
      id: id("employee"),
      terminationDate: null,
      ...values,
    };
    state.employees.push(row);
    return row;
  },
);

const holidays = model(
  () => state.holidays,
  () => none(),
  (data) => {
    const row = { id: id("holiday"), ...scalars(data) };
    state.holidays.push(row);
    return row;
  },
);

const leaveBalances = model(
  () => state.leaveBalances,
  () => none(),
  (data) => {
    const row = { id: id("balance"), ...scalars(data) };
    state.leaveBalances.push(row);
    return row;
  },
);

const leaveRequests = model(
  () => state.leaveRequests,
  leaveRequestRelations,
  (data) => {
    const row = {
      id: id("leave"),
      comment: null,
      decisionNote: null,
      decidedById: null,
      decidedAt: null,
      ...scalars(data),
    };
    state.leaveRequests.push(row);
    return row;
  },
);

const onboardingTasks = model(
  () => state.onboardingTasks,
  onboardingTaskRelations,
  (data) => {
    const row = {
      id: id("onboarding-task"),
      completedAt: null,
      completedById: null,
      ...scalars(data),
    };
    state.onboardingTasks.push(row);
    return row;
  },
);

const offboardingRecords = model(
  () => state.offboardingRecords,
  offboardingRelations,
  (data) => {
    const row = {
      id: id("offboarding"),
      completedAt: null,
      cancelledAt: null,
      updatedAt: new Date(),
      ...scalars(data),
    };
    state.offboardingRecords.push(row);
    const nested = data.tasks;
    if (isRelationWrite(nested)) {
      const tasks = Array.isArray(nested.create) ? nested.create : [nested.create];
      for (const task of tasks) {
        state.offboardingTasks.push({
          id: id("offboarding-task"),
          completedAt: null,
          completedById: null,
          ...scalars(task),
          offboardingId: row.id,
        });
      }
    }
    return row;
  },
);

const offboardingTasks = model(
  () => state.offboardingTasks,
  offboardingTaskRelations,
  (data) => {
    const row = {
      id: id("offboarding-task"),
      completedAt: null,
      completedById: null,
      ...scalars(data),
    };
    state.offboardingTasks.push(row);
    return row;
  },
);

const auditLogs = model(
  () => state.auditLogs,
  () => none(),
  (data) => {
    const row = { id: id("audit"), ...scalars(data) };
    state.auditLogs.push(row);
    return row;
  },
);

const notifications = model(
  () => state.notifications,
  () => none(),
  (data) => {
    const row = {
      id: id("notification"),
      error: null,
      sentAt: null,
      ...scalars(data),
    };
    state.notifications.push(row);
    return row;
  },
);

type MemoryDelegate = ReturnType<typeof model>;

type MemoryClient = {
  department: MemoryDelegate;
  employee: MemoryDelegate;
  holiday: MemoryDelegate;
  leaveBalance: MemoryDelegate;
  leaveRequest: MemoryDelegate;
  onboardingTask: MemoryDelegate;
  offboardingRecord: MemoryDelegate;
  offboardingTask: MemoryDelegate;
  auditLog: MemoryDelegate;
  notification: MemoryDelegate;
  $transaction<T>(run: (tx: MemoryClient) => Promise<T>): Promise<T>;
};

export const prisma: MemoryClient = {
  department: departments,
  employee: employees,
  holiday: holidays,
  leaveBalance: leaveBalances,
  leaveRequest: leaveRequests,
  onboardingTask: onboardingTasks,
  offboardingRecord: offboardingRecords,
  offboardingTask: offboardingTasks,
  auditLog: auditLogs,
  notification: notifications,
  async $transaction<T>(run: (tx: MemoryClient) => Promise<T>): Promise<T> {
    const backup = structuredClone(state);
    try {
      return await run(prisma);
    } catch (error) {
      state = backup;
      throw error;
    }
  },
};

export function seedDepartment(departmentId = "department-eng"): void {
  state.departments.push({ id: departmentId, name: "Engineering" });
}

export function seedHoliday(date: string, name: string): void {
  state.holidays.push({ id: id("holiday"), date: calendarDate(date), name });
}

export function seedEmployee(input: {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  status: "ONBOARDING" | "ACTIVE" | "OFFBOARDING" | "TERMINATED";
  startDate: string;
  balance?: {
    year: number;
    entitledDays: number;
    usedDays: number;
    adjustmentDays: number;
  };
}): { id: string } {
  const employeeId = input.id ?? id("employee");
  state.employees.push({
    id: employeeId,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: null,
    jobTitle: "Support engineer",
    departmentId: "department-eng",
    salary: "88000",
    startDate: calendarDate(input.startDate),
    status: input.status,
    terminationDate: null,
  });

  if (input.balance) {
    state.leaveBalances.push({
      id: id("balance"),
      employeeId,
      year: input.balance.year,
      leaveType: "ANNUAL",
      entitledDays: input.balance.entitledDays,
      usedDays: input.balance.usedDays,
      adjustmentDays: input.balance.adjustmentDays,
    });
  }

  return { id: employeeId };
}

export function seedLeave(input: {
  employeeId: string;
  type?: "ANNUAL" | "SICK" | "UNPAID" | "OTHER";
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  startDate: string;
  endDate: string;
  countedDays: number;
}): { id: string } {
  const leaveId = id("leave");
  state.leaveRequests.push({
    id: leaveId,
    employeeId: input.employeeId,
    type: input.type ?? "ANNUAL",
    status: input.status,
    startDate: calendarDate(input.startDate),
    endDate: calendarDate(input.endDate),
    countedDays: input.countedDays,
    comment: null,
    decisionNote: null,
    decidedById: null,
    decidedAt: null,
  });
  return { id: leaveId };
}

export function readMemory() {
  return {
    employees: state.employees.map((employee) => ({
      id: String(employee.id),
      email: String(employee.email),
      status: String(employee.status),
      startDate: isoFromDate(employee.startDate as Date),
      terminationDate:
        employee.terminationDate instanceof Date
          ? isoFromDate(employee.terminationDate)
          : null,
    })),
    leaveRequests: state.leaveRequests.map((leave) => ({
      id: String(leave.id),
      employeeId: String(leave.employeeId),
      type: String(leave.type),
      status: String(leave.status),
      startDate: isoFromDate(leave.startDate as Date),
      endDate: isoFromDate(leave.endDate as Date),
      countedDays: Number(leave.countedDays),
      decisionNote: leave.decisionNote == null ? null : String(leave.decisionNote),
    })),
    balances: state.leaveBalances.map((balance) => ({
      employeeId: String(balance.employeeId),
      year: Number(balance.year),
      leaveType: String(balance.leaveType),
      entitledDays: Number(balance.entitledDays),
      usedDays: Number(balance.usedDays),
      adjustmentDays: Number(balance.adjustmentDays),
    })),
    onboardingTasks: state.onboardingTasks.map((task) => ({
      id: String(task.id),
      employeeId: String(task.employeeId),
      templateKey: String(task.templateKey),
      required: Boolean(task.required),
      status: String(task.status),
    })),
    offboardingRecords: state.offboardingRecords.map((record) => ({
      id: String(record.id),
      employeeId: String(record.employeeId),
      status: String(record.status),
      previousEmployeeStatus: String(record.previousEmployeeStatus),
      terminationDate: isoFromDate(record.terminationDate as Date),
    })),
    offboardingTasks: state.offboardingTasks.map((task) => ({
      id: String(task.id),
      offboardingId: String(task.offboardingId),
      templateKey: String(task.templateKey),
      required: Boolean(task.required),
      status: String(task.status),
      description: String(task.description),
    })),
    auditActions: state.auditLogs.map((entry) => String(entry.action)),
    notifications: state.notifications.map((notification) => ({
      type: String(notification.type),
      status: String(notification.status),
    })),
  };
}
