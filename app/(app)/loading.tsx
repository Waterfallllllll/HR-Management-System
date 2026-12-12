import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[1024px]:grid-cols-4">
        {["metrics-1", "metrics-2", "metrics-3", "metrics-4"].map((key) => (
          <Skeleton key={key} className="h-24 rounded-sm bg-neutral-container" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-sm bg-neutral-container" />
    </div>
  );
}
