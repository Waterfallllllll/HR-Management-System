import { describe, expect, it } from "vitest";

import {
  buildOnboardingQueue,
  type OnboardingQueuePerson,
  type OnboardingQueueTask,
} from "@/lib/hr/onboarding";

const today = "2026-12-12";

function task(
  patch: Partial<OnboardingQueueTask> &
    Pick<OnboardingQueueTask, "id" | "status" | "dueDate" | "sortOrder">,
): OnboardingQueueTask {
  return {
    title: "Prepare the employment contract",
    required: true,
    ...patch,
  };
}

function person(
  patch: Partial<OnboardingQueuePerson> & Pick<OnboardingQueuePerson, "id">,
): OnboardingQueuePerson {
  return {
    firstName: "Ada",
    lastName: "Lovelace",
    jobTitle: "Engineer",
    departmentName: "Product",
    startDate: "2026-12-01",
    status: "ONBOARDING",
    tasks: [],
    ...patch,
  };
}

describe("onboarding queue", () => {
  it("keeps onboarding people and sorts by start date, then last name", () => {
    const cards = buildOnboardingQueue(
      [
        person({
          id: "later",
          lastName: "Nguyen",
          startDate: "2026-04-02",
        }),
        person({
          id: "active",
          lastName: "Adams",
          startDate: "2026-01-01",
          status: "ACTIVE",
        }),
        person({
          id: "same-day-zhao",
          firstName: "Wei",
          lastName: "Zhao",
          startDate: "2026-03-01",
        }),
        person({
          id: "earliest",
          lastName: "Chen",
          startDate: "2026-02-01",
        }),
        person({
          id: "same-day-adams",
          firstName: "Bea",
          lastName: "Adams",
          startDate: "2026-03-01",
        }),
        person({
          id: "same-day-adams-first",
          firstName: "Ann",
          lastName: "Adams",
          startDate: "2026-03-01",
        }),
        person({
          id: "offboarding",
          status: "OFFBOARDING",
          startDate: "2026-01-15",
        }),
      ],
      today,
    );

    expect(cards.map((card) => card.id)).toEqual([
      "earliest",
      "same-day-adams-first",
      "same-day-adams",
      "same-day-zhao",
      "later",
    ]);
    expect(cards[0]?.href).toBe("/employees/earliest?tab=onboarding");
  });

  it("marks ready when every required task is done and still lists open optional work", () => {
    const [card] = buildOnboardingQueue(
      [
        person({
          id: "emp_1",
          tasks: [
            task({
              id: "contract",
              sortOrder: 1,
              status: "DONE",
              dueDate: "2026-12-01",
            }),
            task({
              id: "buddy",
              sortOrder: 6,
              title: "Assign a buddy",
              required: false,
              status: "TODO",
              dueDate: "2026-12-20",
            }),
          ],
        }),
      ],
      today,
    );

    expect(card?.readyToActivate).toBe(true);
    expect(card?.progressLabel).toBe("1 of 1 required");
    expect(card?.href).toBe("/employees/emp_1?tab=onboarding");
    expect(card?.upcomingTasks).toEqual([
      {
        id: "buddy",
        title: "Assign a buddy",
        status: "TODO",
        dueDate: "2026-12-20",
        overdue: false,
      },
    ]);
  });

  it("shows the two open tasks with the earliest due dates", () => {
    const [card] = buildOnboardingQueue(
      [
        person({
          id: "emp_2",
          tasks: [
            task({
              id: "later",
              sortOrder: 5,
              title: "Run the intro briefing",
              status: "TODO",
              dueDate: "2026-12-30",
            }),
            task({
              id: "overdue",
              sortOrder: 3,
              title: "Issue equipment",
              status: "TODO",
              dueDate: "2026-12-01",
            }),
            task({
              id: "done",
              sortOrder: 1,
              status: "DONE",
              dueDate: "2026-12-01",
            }),
            task({
              id: "next",
              sortOrder: 4,
              title: "Grant access to company systems",
              status: "IN_PROGRESS",
              dueDate: "2026-12-20",
            }),
            task({
              id: "skipped",
              sortOrder: 6,
              title: "Assign a buddy",
              required: false,
              status: "SKIPPED",
              dueDate: "2026-12-05",
            }),
          ],
        }),
      ],
      today,
    );

    expect(card?.readyToActivate).toBe(false);
    expect(card?.progressLabel).toBe("1 of 4 required");
    expect(card?.upcomingTasks).toEqual([
      {
        id: "overdue",
        title: "Issue equipment",
        status: "TODO",
        dueDate: "2026-12-01",
        overdue: true,
      },
      {
        id: "next",
        title: "Grant access to company systems",
        status: "IN_PROGRESS",
        dueDate: "2026-12-20",
        overdue: false,
      },
    ]);
  });
});
