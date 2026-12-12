"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function SectionError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-md rounded-md border border-outline bg-surface p-5 shadow-sm">
      <h2 className="text-base leading-6 font-semibold text-on-surface">
        Couldn&apos;t load this section
      </h2>
      <Button
        className="mt-4 h-9 rounded-sm bg-primary px-3 text-sm text-on-primary hover:bg-primary-hover"
        onClick={() => retry()}
      >
        Try again
      </Button>
    </div>
  );
}
