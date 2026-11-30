"use client";

import { Badge, Flex, Progress, Tooltip, Typography, theme } from "antd";

import type { Item } from "./types";
import { usableQuantity } from "./types";

/** Usable vs total bar with an under-repair badge. */
export function StockBar({ item, compact = false }: { item: Item; compact?: boolean }) {
  const { token } = theme.useToken();
  const usable = usableQuantity(item);
  const percent = item.total_quantity ? Math.round((usable / item.total_quantity) * 100) : 0;

  return (
    <Tooltip
      title={`${usable} usable · ${item.under_repair_quantity} under repair · ${item.total_quantity} total`}
    >
      <Flex vertical gap={2} style={{ minWidth: compact ? 120 : 160 }}>
        <Flex justify="space-between" align="baseline" gap={8}>
          <Typography.Text strong>
            {usable}
            <Typography.Text type="secondary"> / {item.total_quantity}</Typography.Text>
          </Typography.Text>
          {item.under_repair_quantity > 0 && (
            <Badge status="warning" text={`${item.under_repair_quantity} repair`} />
          )}
        </Flex>
        <Progress
          percent={percent}
          showInfo={false}
          size="small"
          status={item.total_quantity === 0 ? "exception" : "normal"}
          strokeColor={percent < 50 ? token.colorWarning : undefined}
        />
      </Flex>
    </Tooltip>
  );
}
