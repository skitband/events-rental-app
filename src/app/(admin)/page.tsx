import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return (
    <ComingSoon
      title="Dashboard"
      phase={8}
      description="Today's deliveries and pickups, upcoming bookings, open quotations and unpaid balances."
    />
  );
}
