import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Customers" };

export default function Page() {
  return (
    <ComingSoon
      title="Customers"
      phase={3}
      description="Customer contacts and booking history."
    />
  );
}
