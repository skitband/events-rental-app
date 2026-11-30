"use client";

import { App, AutoComplete, Button, Col, Drawer, Flex, Form, Input, InputNumber, Row, Switch } from "antd";
import { useMemo, useState } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";
import { friendlyError } from "@/lib/supabase/errors";

import { useCreateItem, useUpdateItem } from "./api";
import type { Item, ItemFormValues } from "./types";

const ERRORS = { "23505": "An item with this name already exists." };

export function ItemFormDrawer({
  open,
  item,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** Item to edit, or null to create a new one. */
  item: Item | null;
  categories: string[];
  onClose: () => void;
  onSaved?: (item: Item) => void;
}) {
  const { message } = App.useApp();
  const isMobile = useIsMobile();
  const [form] = Form.useForm<ItemFormValues>();
  const [categorySearch, setCategorySearch] = useState("");
  const create = useCreateItem();
  const update = useUpdateItem();
  const isEdit = Boolean(item);
  const saving = create.isPending || update.isPending;

  const categoryOptions = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    return categories
      .filter((c) => !q || c.toLowerCase().includes(q))
      .map((c) => ({ value: c, label: c }));
  }, [categories, categorySearch]);

  async function onFinish(values: ItemFormValues) {
    try {
      const saved = item
        ? await update.mutateAsync({ id: item.id, values })
        : await create.mutateAsync(values);
      message.success(isEdit ? "Item updated" : "Item added");
      onSaved?.(saved);
      onClose();
    } catch (err) {
      message.error(friendlyError(err, ERRORS));
    }
  }

  const initialValues: Partial<ItemFormValues> = item
    ? {
        name: item.name,
        category: item.category,
        description: item.description,
        daily_rate: item.daily_rate,
        is_active: item.is_active,
      }
    : { daily_rate: 0, initial_quantity: 0 };

  return (
    <Drawer
      title={isEdit ? `Edit ${item?.name}` : "Add item"}
      placement={isMobile ? "bottom" : "right"}
      size={isMobile ? "90%" : 480}
      open={open}
      onClose={onClose}
      destroyOnHidden
      footer={
        <Flex justify="end" gap={8}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            {isEdit ? "Save changes" : "Add item"}
          </Button>
        </Flex>
      }
    >
      <Form<ItemFormValues>
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={onFinish}
        requiredMark="optional"
      >
        <Form.Item
          name="name"
          label="Item name"
          rules={[{ required: true, whitespace: true, message: "Enter the item name" }]}
        >
          <Input placeholder="e.g. White Monobloc Chair" maxLength={120} showCount />
        </Form.Item>

        <Form.Item name="category" label="Category" extra="Pick one or type a new category.">
          <AutoComplete
            options={categoryOptions}
            onSearch={setCategorySearch}
            placeholder="e.g. Chairs, Tables, Linens"
            allowClear
          />
        </Form.Item>

        <Row gutter={16}>
          <Col xs={24} sm={isEdit ? 24 : 12}>
            <Form.Item
              name="daily_rate"
              label="Daily rate"
              rules={[{ required: true, message: "Enter the daily rate" }]}
            >
              <InputNumber<number>
                prefix="₱"
                min={0}
                step={5}
                precision={2}
                style={{ width: "100%" }}
                inputMode="decimal"
              />
            </Form.Item>
          </Col>
          {!isEdit && (
            <Col xs={24} sm={12}>
              <Form.Item
                name="initial_quantity"
                label="Starting quantity"
                tooltip="Recorded in the stock history as a purchase. Later changes use Adjust stock."
              >
                <InputNumber<number>
                  min={0}
                  precision={0}
                  style={{ width: "100%" }}
                  suffix="units"
                  inputMode="numeric"
                />
              </Form.Item>
            </Col>
          )}
        </Row>

        <Form.Item name="description" label="Description">
          <Input.TextArea
            autoSize={{ minRows: 2, maxRows: 5 }}
            placeholder="Size, color, material, notes for staff…"
          />
        </Form.Item>

        {isEdit && (
          <Form.Item
            name="is_active"
            label="Available for booking"
            valuePropName="checked"
            extra="Inactive items are hidden from new bookings but keep their history."
          >
            <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
          </Form.Item>
        )}
      </Form>
    </Drawer>
  );
}
