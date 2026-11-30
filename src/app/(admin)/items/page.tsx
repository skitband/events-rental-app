import type { Metadata } from "next";

import { ItemsPage } from "@/features/items/ItemsPage";

export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return <ItemsPage />;
}
