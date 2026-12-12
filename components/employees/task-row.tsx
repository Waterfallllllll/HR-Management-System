"use client";

import { Ellipsis } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { updateOnboardingTask } from "@/lib/actions/employees";
import { updateOffboardingTask } from "@/lib/actions/offboarding";
import {
  isTaskOverdue,
  TASK_COMMAND_LABEL,
  taskCommandStatus,
  taskMenuCommands,
  taskOwnerLabel,
  type OnboardingTaskView,
  type TaskCommand,
} from "@/lib/hr/employee-card";

export type TaskRowModel = Omit<OnboardingTaskView, "dueDate"> & {
  dueDate: string | null;
};

export function TaskRow({
  task,
  today,
  commandsVisible,
  process = "onboarding",
}: {
  task: TaskRowModel;
  today: string;
  commandsVisible: boolean;
  process?: "onboarding" | "offboarding";
}) {
  const commands = taskMenuCommands(task, commandsVisible);
  const overdue = isTaskOverdue(task, today);

  return (
    <li className="flex items-start gap-3 border-b border-outline py-3 last:border-b-0">
      <StatusBadge kind="task" status={task.status} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <p className="text-sm leading-5 text-on-surface">{task.title}</p>
          {task.required ? (
            <span className="text-xs leading-4 font-medium text-secondary">
              Required
            </span>
          ) : null}
        </div>
        <p className="text-xs leading-4 text-on-surface-variant">
          Owner: {taskOwnerLabel(task.owner)}
        </p>
        {task.description ? (
          <p className="mt-1 text-sm leading-5 text-on-surface-variant">
            {task.description}
          </p>
        ) : null}
      </div>
      {task.dueDate ? (
        <div
          className={
            overdue
              ? "shrink-0 text-right text-sm leading-5 text-warning"
              : "shrink-0 text-right text-sm leading-5 text-on-surface"
          }
        >
          <time dateTime={task.dueDate}>{task.dueDate}</time>
          {overdue ? <p>Overdue</p> : null}
        </div>
      ) : null}
      {commands.length > 0 ? (
        <TaskMenu
          taskId={task.id}
          title={task.title}
          commands={commands}
          process={process}
        />
      ) : null}
    </li>
  );
}

function TaskMenu({
  taskId,
  title,
  commands,
  process,
}: {
  taskId: string;
  title: string;
  commands: TaskCommand[];
  process: "onboarding" | "offboarding";
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              aria-label={`Actions for ${title}`}
              className="size-9 rounded-sm border-outline bg-surface text-secondary hover:bg-neutral"
            />
          }
        >
          <Ellipsis aria-hidden strokeWidth={1.75} />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-36 rounded-md border border-outline bg-surface p-1 text-on-surface shadow-sm ring-0"
        >
          {commands.map((command) => (
            <DropdownMenuItem
              key={command}
              className="rounded-sm px-2 py-1.5 text-sm leading-5 text-on-surface focus:bg-neutral"
              onClick={() => {
                void (async () => {
                  setError(null);
                  const status = taskCommandStatus(command);
                  const result =
                    process === "offboarding"
                      ? await updateOffboardingTask({ taskId, status })
                      : await updateOnboardingTask({ taskId, status });
                  if (!result.ok) {
                    setError(result.error.message);
                    return;
                  }
                  router.refresh();
                })();
              }}
            >
              {TASK_COMMAND_LABEL[command]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? (
        <p className="max-w-40 text-right text-xs leading-4 text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
