import { Skeleton } from "@/components/ui/skeleton";

export function OffboardingRecordSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 min-[1024px]:flex-row min-[1024px]:items-start min-[1024px]:justify-between">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-64 rounded-sm bg-neutral-container" />
          <Skeleton className="h-16 w-80 rounded-sm bg-neutral-container" />
        </div>
        <div className="flex flex-col items-start gap-3 min-[1024px]:items-end">
          <Skeleton className="h-5 w-24 rounded-full bg-neutral-container" />
          <Skeleton className="h-9 w-40 rounded-sm bg-neutral-container" />
        </div>
      </div>
      <Skeleton className="h-80 rounded-md bg-neutral-container" />
    </div>
  );
}
