import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Bookings" };

export default function Page() {
  return (
    <ComingSoon
      title="Bookings"
      phase={4}
      description="Create quotations, check live availability, and confirm bookings."
    />
  );
}
