import { Skeleton } from "@/components/ui/skeleton";

export default function NewOffboardingLoading() {
  return (
    <div className="w-full max-w-[720px] rounded-md border border-outline bg-surface p-5 shadow-sm">
      <div className="grid grid-cols-1 gap-4 min-[1024px]:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="flex flex-col gap-1">
            <Skeleton className="h-4 w-24 rounded-sm bg-neutral-container" />
            <Skeleton className="h-9 w-full rounded-sm bg-neutral-container" />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-1">
        <Skeleton className="h-4 w-24 rounded-sm bg-neutral-container" />
        <Skeleton className="h-9 w-full rounded-sm bg-neutral-container" />
      </div>
      <div className="mt-4 flex flex-col gap-1">
        <Skeleton className="h-4 w-24 rounded-sm bg-neutral-container" />
        <Skeleton className="h-24 w-full rounded-sm bg-neutral-container" />
      </div>
    </div>
  );
}
