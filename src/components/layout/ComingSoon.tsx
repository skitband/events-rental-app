"use client";

import { Card, Empty, Typography } from "antd";
import type { ReactNode } from "react";

import { PageHeader } from "./PageHeader";

/** Placeholder for modules that will be built in later phases. */
export function ComingSoon({
  title,
  phase,
  description,
}: {
  title: string;
  phase: number;
  description: ReactNode;
}) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <Empty description={description}>
          <Typography.Text type="secondary">Planned for Phase {phase}</Typography.Text>
        </Empty>
      </Card>
    </>
  );
}
