import { Skeleton } from "@/components/ui/skeleton";

export default function OnboardingLoading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-5 w-64 rounded-sm bg-neutral-container" />
      <div className="flex flex-col gap-4">
        {["card-1", "card-2", "card-3"].map((key) => (
          <Skeleton
            key={key}
            className="h-48 rounded-md bg-neutral-container"
          />
        ))}
      </div>
    </div>
  );
}
