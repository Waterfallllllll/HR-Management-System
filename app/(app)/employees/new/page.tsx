import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "New employee",
};

export default function NewEmployeePage() {
  return (
    <PageDescription>Saving creates the onboarding tasks</PageDescription>
  );
}
