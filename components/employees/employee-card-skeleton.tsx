import { Skeleton } from "@/components/ui/skeleton";

export function EmployeeCardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 min-[1024px]:flex-row min-[1024px]:items-start min-[1024px]:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64 rounded-sm bg-neutral-container" />
          <Skeleton className="h-5 w-48 rounded-sm bg-neutral-container" />
        </div>
        <Skeleton className="h-9 w-40 rounded-sm bg-neutral-container" />
      </div>
      <Skeleton className="h-9 w-full max-w-md rounded-sm bg-neutral-container" />
      <Skeleton className="h-48 rounded-md bg-neutral-container" />
    </div>
  );
}
