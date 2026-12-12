import { Skeleton } from "@/components/ui/skeleton";

export default function LeaveCalendarLoading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-5 w-80 rounded-sm bg-neutral-container" />
      <div className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-outline px-4 py-3">
          <Skeleton className="h-9 w-16 rounded-sm bg-neutral-container" />
          <Skeleton className="h-6 w-36 rounded-sm bg-neutral-container" />
          <Skeleton className="h-9 w-16 rounded-sm bg-neutral-container" />
        </div>
        <Skeleton className="h-96 rounded-none bg-neutral-container" />
      </div>
    </div>
  );
}
