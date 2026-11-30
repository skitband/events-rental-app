import type { Item, StockAdjustmentReason } from "./types";
import { usableQuantity } from "./types";

type ReasonMeta = {
  label: string;
  description: string;
  color: string;
  /** Which counter the reason changes. */
  affects: "total" | "repair";
  /** +1 adds, -1 removes, 0 = signed input (correction). */
  direction: 1 | -1 | 0;
};

export const ADJUSTMENT_REASONS: Record<StockAdjustmentReason, ReasonMeta> = {
  purchase: {
    label: "Purchase / add",
    description: "New units bought or added to stock",
    color: "green",
    affects: "total",
    direction: 1,
  },
  damaged: {
    label: "Damaged",
    description: "Move usable units to Under Repair",
    color: "orange",
    affects: "repair",
    direction: 1,
  },
  repaired: {
    label: "Repaired",
    description: "Return repaired units to usable stock",
    color: "blue",
    affects: "repair",
    direction: -1,
  },
  lost: {
    label: "Lost",
    description: "Units lost or not returned",
    color: "red",
    affects: "total",
    direction: -1,
  },
  retired: {
    label: "Retired / disposed",
    description: "Units permanently removed from stock",
    color: "default",
    affects: "total",
    direction: -1,
  },
  correction: {
    label: "Count correction",
    description: "Fix the total after a physical count (+ or −)",
    color: "purple",
    affects: "total",
    direction: 0,
  },
};

export const REASON_ORDER: StockAdjustmentReason[] = [
  "purchase",
  "damaged",
  "repaired",
  "lost",
  "retired",
  "correction",
];

/** Stock counts after applying an adjustment (mirrors adjust_stock() in the DB). */
export function previewAdjustment(
  item: Pick<Item, "total_quantity" | "under_repair_quantity">,
  reason: StockAdjustmentReason,
  quantity: number,
) {
  const meta = ADJUSTMENT_REASONS[reason];
  const signed = meta.direction === 0 ? quantity : meta.direction * quantity;
  const total = meta.affects === "total" ? item.total_quantity + signed : item.total_quantity;
  const repair =
    meta.affects === "repair" ? item.under_repair_quantity + signed : item.under_repair_quantity;
  return { total, repair, usable: total - repair, signed };
}

/** Returns an error message if the adjustment isn't allowed, otherwise null. */
export function validateAdjustment(
  item: Pick<Item, "total_quantity" | "under_repair_quantity">,
  reason: StockAdjustmentReason,
  quantity: number | null | undefined,
) {
  if (!quantity) return "Enter a quantity";
  if (reason !== "correction" && quantity < 0) return "Quantity must be positive";

  const usable = usableQuantity(item);
  switch (reason) {
    case "damaged":
    case "lost":
    case "retired":
      if (quantity > usable) return `Only ${usable} usable unit(s) available`;
      break;
    case "repaired":
      if (quantity > item.under_repair_quantity)
        return `Only ${item.under_repair_quantity} unit(s) are under repair`;
      break;
    case "correction":
      if (item.total_quantity + quantity < item.under_repair_quantity)
        return `Total can't go below the ${item.under_repair_quantity} unit(s) under repair`;
      break;
  }
  return null;
}
