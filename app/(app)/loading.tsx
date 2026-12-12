import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-5 w-52 rounded-sm bg-neutral-container" />
      <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[1024px]:grid-cols-4">
        {["metrics-1", "metrics-2", "metrics-3", "metrics-4"].map((key) => (
          <Skeleton key={key} className="h-28 rounded-md bg-neutral-container" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Skeleton className="h-64 rounded-md bg-neutral-container" />
        <Skeleton className="h-64 rounded-md bg-neutral-container" />
      </div>
      <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
        <Skeleton className="h-80 rounded-md bg-neutral-container" />
        <Skeleton className="h-80 rounded-md bg-neutral-container" />
      </div>
      <Skeleton className="h-64 rounded-md bg-neutral-container" />
    </div>
  );
}
