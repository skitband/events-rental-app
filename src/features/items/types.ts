export type Item = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  daily_rate: number;
  total_quantity: number;
  under_repair_quantity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ItemFormValues = {
  name: string;
  category?: string | null;
  description?: string | null;
  daily_rate: number;
  is_active?: boolean;
  /** Only used when creating; recorded as a "purchase" adjustment. */
  initial_quantity?: number;
};

export type StockAdjustmentReason =
  | "purchase"
  | "lost"
  | "retired"
  | "damaged"
  | "repaired"
  | "correction";

export type StockAdjustment = {
  id: string;
  item_id: string;
  reason: StockAdjustmentReason;
  /** Signed change applied to the item. */
  quantity: number;
  booking_id: string | null;
  notes: string | null;
  created_at: string;
};

export type AdjustStockInput = {
  itemId: string;
  reason: StockAdjustmentReason;
  quantity: number;
  notes?: string | null;
};

export type ItemStatusFilter = "active" | "inactive" | "all";

export function usableQuantity(item: Pick<Item, "total_quantity" | "under_repair_quantity">) {
  return item.total_quantity - item.under_repair_quantity;
}
