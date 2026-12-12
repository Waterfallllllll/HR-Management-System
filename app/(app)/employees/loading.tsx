import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeesLoading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-3 min-[1024px]:flex-row min-[1024px]:items-center min-[1024px]:justify-between">
        <Skeleton className="h-5 w-64 rounded-sm bg-neutral-container" />
        <Skeleton className="h-9 w-36 rounded-sm bg-neutral-container" />
      </div>
      <div className="flex flex-col items-start gap-4 min-[1024px]:flex-row min-[1024px]:items-end">
        <Skeleton className="h-9 w-full flex-1 rounded-sm bg-neutral-container" />
        <Skeleton className="h-9 w-[180px] rounded-sm bg-neutral-container" />
        <Skeleton className="h-9 w-[180px] rounded-sm bg-neutral-container" />
        <Skeleton className="h-9 w-24 rounded-sm bg-neutral-container" />
      </div>
      <Skeleton className="h-80 rounded-md bg-neutral-container" />
    </div>
  );
}
