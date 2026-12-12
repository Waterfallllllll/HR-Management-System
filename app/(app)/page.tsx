import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Обзор",
};

export default function OverviewPage() {
  return <PageDescription>Состояние компании на сегодня</PageDescription>;
}
