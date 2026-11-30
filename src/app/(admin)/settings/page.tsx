import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsForm } from "@/features/settings/SettingsForm";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Business settings" />
      <SettingsForm />
    </>
  );
}
