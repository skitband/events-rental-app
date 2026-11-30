import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/ComingSoon";

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return (
    <ComingSoon
      title="Calendar"
      phase={8}
      description="Month view of bookings and free stock per day."
    />
  );
}
