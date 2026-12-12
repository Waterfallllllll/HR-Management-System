import { FinishOnboardingDialog } from "@/components/employees/finish-onboarding-dialog";
import { Button } from "@/components/ui/button";
import { RequiredProgress } from "@/components/employees/required-progress";
import { TaskRow } from "@/components/employees/task-row";
import {
  onboardingCommandsVisible,
  onboardingFinishState,
  requiredProgressLabel,
  requiredTaskCounts,
  tasksInOrder,
  type EmployeeCard,
} from "@/lib/hr/employee-card";

export function EmployeeOnboarding({
  employee,
  today,
}: {
  employee: EmployeeCard;
  today: string;
}) {
  const tasks = tasksInOrder(employee.tasks);
  const progress = requiredTaskCounts(tasks);
  const finish = onboardingFinishState(employee.status, tasks);
  const label = requiredProgressLabel(progress.done, progress.total);

  return (
    <section
      id="onboarding"
      aria-labelledby="employee-tab-onboarding"
      className="scroll-mt-16 rounded-md border border-outline bg-surface p-5 shadow-sm"
    >
      <div className="flex flex-col gap-4">
        <RequiredProgress
          id={`employee-${employee.id}-onboarding`}
          done={progress.done}
          total={progress.total}
          label={label}
        />
        {finish.kind === "ready" ? (
          <div className="rounded-sm bg-primary-container p-4 text-primary">
            <FinishOnboardingDialog employeeId={employee.id} />
          </div>
        ) : null}
        {finish.kind === "blocked" ? (
          <div className="flex flex-col items-start gap-2">
            <Button
              type="button"
              disabled
              className="h-9 rounded-sm bg-primary px-3 text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover"
            >
              Finish onboarding
            </Button>
            <p
              id="onboarding-remaining"
              className="text-sm leading-5 text-on-surface"
            >
              Finish the required onboarding tasks first.
            </p>
            <ul className="list-disc pl-5 text-sm leading-5 text-on-surface">
              {finish.remaining.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <ul>
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              commandsVisible={onboardingCommandsVisible(employee.status)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
