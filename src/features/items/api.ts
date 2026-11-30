"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";

import type { AdjustStockInput, Item, ItemFormValues, StockAdjustment } from "./types";

export const itemKeys = {
  all: ["items"] as const,
  detail: (id: string) => ["items", id] as const,
  adjustments: (id: string) => ["items", id, "adjustments"] as const,
};

export function useItems() {
  return useQuery({
    queryKey: itemKeys.all,
    queryFn: async () => {
      const { data, error } = await createClient().from("items").select("*").order("name");
      if (error) throw error;
      return data as Item[];
    },
  });
}

export function useItem(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: itemKeys.detail(id),
    queryFn: async () => {
      const { data, error } = await createClient().from("items").select("*").eq("id", id).single();
      if (error) throw error;
      return data as Item;
    },
    // Show the row from the list instantly while the detail loads
    initialData: () => queryClient.getQueryData<Item[]>(itemKeys.all)?.find((i) => i.id === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(itemKeys.all)?.dataUpdatedAt,
    retry: false,
  });
}

export function useStockAdjustments(itemId: string) {
  return useQuery({
    queryKey: itemKeys.adjustments(itemId),
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("stock_adjustments")
        .select("*")
        .eq("item_id", itemId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data as StockAdjustment[];
    },
  });
}

function toRow(values: ItemFormValues) {
  return {
    name: values.name.trim(),
    category: values.category?.trim() || null,
    description: values.description?.trim() || null,
    daily_rate: values.daily_rate ?? 0,
    ...(values.is_active === undefined ? {} : { is_active: values.is_active }),
  };
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: ItemFormValues) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("items")
        .insert({ ...toRow(values), total_quantity: 0 })
        .select("*")
        .single();
      if (error) throw error;

      // Initial stock goes through adjust_stock so it shows up in the history
      const qty = values.initial_quantity ?? 0;
      if (qty > 0) {
        const adjusted = await supabase
          .rpc("adjust_stock", {
            p_item_id: data.id,
            p_reason: "purchase",
            p_quantity: qty,
            p_notes: "Initial stock",
          })
          .single();
        if (adjusted.error) throw adjusted.error;
        return adjusted.data as Item;
      }
      return data as Item;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<ItemFormValues> }) => {
      const patch =
        values.name !== undefined ? toRow(values as ItemFormValues) : { is_active: values.is_active };
      const { data, error } = await createClient()
        .from("items")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Item;
    },
    onSuccess: (item) => queryClient.setQueryData(itemKeys.detail(item.id), item),
    onSettled: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await createClient().from("items").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      queryClient.removeQueries({ queryKey: itemKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: itemKeys.all, exact: true });
    },
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, reason, quantity, notes }: AdjustStockInput) => {
      const { data, error } = await createClient()
        .rpc("adjust_stock", {
          p_item_id: itemId,
          p_reason: reason,
          p_quantity: quantity,
          p_notes: notes?.trim() || null,
        })
        .single();
      if (error) throw error;
      return data as Item;
    },
    onSuccess: (item) => queryClient.setQueryData(itemKeys.detail(item.id), item),
    onSettled: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  });
}
