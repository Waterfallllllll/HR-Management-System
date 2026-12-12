import { describe, expect, it } from "vitest";

import { employeeFieldMessage, parseEmployeeForm } from "@/lib/validators/employee";

const options = {
  today: "2026-12-12",
  departmentIds: ["dept_eng"],
};

const mark = {
  firstName: "Марк",
  lastName: "Ивенс",
  email: "Mark.Evens@Northwind.example",
  phone: "",
  jobTitle: "Support engineer",
  departmentId: "dept_eng",
  salary: "88000",
  startDate: "2026-12-26",
};

describe("parseEmployeeForm", () => {
  it("accepts a new profile and stores the email in lowercase", () => {
    const parsed = parseEmployeeForm(mark, options);

    expect(parsed).toEqual({
      ok: true,
      data: {
        ...mark,
        email: "mark.evens@northwind.example",
        phone: null,
      },
    });
  });

  it("accepts a letter name with a space, apostrophe, or hyphen", () => {
    const parsed = parseEmployeeForm(
      { ...mark, firstName: "Mary Ann", lastName: "O'Brien-Соколова" },
      options,
    );

    expect(parsed.ok).toBe(true);
  });

  it("rejects an empty name, a digit, and a name longer than 50 characters", () => {
    expect(
      parseEmployeeForm({ ...mark, firstName: "  " }, options),
    ).toMatchObject({
      fieldErrors: { firstName: [employeeFieldMessage.firstNameRequired] },
    });

    expect(
      parseEmployeeForm({ ...mark, lastName: "Ивенс2" }, options),
    ).toMatchObject({
      fieldErrors: { lastName: [employeeFieldMessage.nameCharset] },
    });

    expect(
      parseEmployeeForm({ ...mark, firstName: "А".repeat(51) }, options),
    ).toMatchObject({
      fieldErrors: { firstName: [employeeFieldMessage.nameTooLong] },
    });
  });

  it("rejects a bad email and one longer than 120 characters", () => {
    expect(
      parseEmployeeForm({ ...mark, email: "not-an-email" }, options),
    ).toMatchObject({
      fieldErrors: { email: [employeeFieldMessage.emailInvalid] },
    });

    expect(
      parseEmployeeForm(
        { ...mark, email: `${"a".repeat(110)}@northwind.example` },
        options,
      ),
    ).toMatchObject({
      fieldErrors: { email: [employeeFieldMessage.emailTooLong] },
    });
  });

  it("allows an empty phone and rejects a short or lettered one", () => {
    expect(parseEmployeeForm({ ...mark, phone: "   " }, options)).toMatchObject({
      ok: true,
      data: { phone: null },
    });

    expect(
      parseEmployeeForm({ ...mark, phone: "123456" }, options),
    ).toMatchObject({
      fieldErrors: { phone: [employeeFieldMessage.phoneInvalid] },
    });

    expect(
      parseEmployeeForm({ ...mark, phone: "555-0101a" }, options),
    ).toMatchObject({
      fieldErrors: { phone: [employeeFieldMessage.phoneInvalid] },
    });

    expect(
      parseEmployeeForm({ ...mark, phone: "+1 (555) 010-0101" }, options),
    ).toMatchObject({ ok: true });
  });

  it("checks salary bounds and two decimal places", () => {
    expect(parseEmployeeForm({ ...mark, salary: "0" }, options)).toMatchObject({
      fieldErrors: { salary: [employeeFieldMessage.salaryRequired] },
    });

    expect(
      parseEmployeeForm({ ...mark, salary: "10000000" }, options),
    ).toMatchObject({ ok: true });

    expect(
      parseEmployeeForm({ ...mark, salary: "10000000.01" }, options),
    ).toMatchObject({
      fieldErrors: { salary: [employeeFieldMessage.salaryMax] },
    });

    expect(
      parseEmployeeForm({ ...mark, salary: "88000.129" }, options),
    ).toMatchObject({
      fieldErrors: { salary: [employeeFieldMessage.salaryDecimals] },
    });
  });

  it("keeps the start date inside one year of today, including the edges", () => {
    expect(
      parseEmployeeForm({ ...mark, startDate: "2025-12-12" }, options),
    ).toMatchObject({ ok: true });

    expect(
      parseEmployeeForm({ ...mark, startDate: "2027-12-12" }, options),
    ).toMatchObject({ ok: true });

    expect(
      parseEmployeeForm({ ...mark, startDate: "2025-12-11" }, options),
    ).toMatchObject({
      fieldErrors: {
        startDate: [employeeFieldMessage.startDateRange("2025-12-12", "2027-12-12")],
      },
    });
  });

  it("keeps a historical start date when the field is locked", () => {
    const parsed = parseEmployeeForm(
      { ...mark, startDate: "2022-08-15" },
      { ...options, lockStartDate: true },
    );

    expect(parsed).toMatchObject({
      ok: true,
      data: { startDate: "2022-08-15" },
    });
  });

  it("rejects a department that is not in the list", () => {
    expect(
      parseEmployeeForm({ ...mark, departmentId: "dept_missing" }, options),
    ).toMatchObject({
      fieldErrors: { departmentId: [employeeFieldMessage.department] },
    });
  });
});
