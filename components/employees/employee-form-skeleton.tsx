import { Skeleton } from "@/components/ui/skeleton";

export function EmployeeFormSkeleton({
  description = false,
}: {
  description?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {description ? (
        <Skeleton className="h-5 w-72 bg-neutral-container" />
      ) : null}
      <div className="w-full max-w-[720px] rounded-md border border-outline bg-surface p-5">
        <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="flex flex-col gap-1">
              <Skeleton className="h-4 w-24 bg-neutral-container" />
              <Skeleton className="h-9 w-full bg-neutral-container" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
