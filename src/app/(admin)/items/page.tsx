import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return (
    <ComingSoon
      title="Inventory"
      phase={2}
      description="Items, daily rates, stock adjustments and repair status."
    />
  );
}
