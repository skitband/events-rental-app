"use client";

import { ArrowRightOutlined } from "@ant-design/icons";
import {
  Alert,
  App,
  Descriptions,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Tag,
  Typography,
  theme,
} from "antd";

import { friendlyError } from "@/lib/supabase/errors";

import { useAdjustStock } from "./api";
import { ADJUSTMENT_REASONS, REASON_ORDER, previewAdjustment, validateAdjustment } from "./constants";
import type { Item, StockAdjustmentReason } from "./types";
import { usableQuantity } from "./types";

type FormValues = {
  reason: StockAdjustmentReason;
  quantity: number | null;
  notes?: string;
};

function Change({ from, to }: { from: number; to: number }) {
  const { token } = theme.useToken();
  if (from === to) return <Typography.Text>{to}</Typography.Text>;
  return (
    <Flex align="center" gap={6} wrap>
      <Typography.Text type="secondary">{from}</Typography.Text>
      <ArrowRightOutlined style={{ fontSize: 11, color: token.colorTextTertiary }} />
      <Typography.Text strong type={to < from ? "danger" : "success"}>
        {to}
      </Typography.Text>
    </Flex>
  );
}

export function AdjustStockModal({ item, onClose }: { item: Item; onClose: () => void }) {
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const adjust = useAdjustStock();
  const reason = Form.useWatch("reason", form) ?? "purchase";
  const quantity = Form.useWatch("quantity", form) ?? 0;

  const error = quantity ? validateAdjustment(item, reason, quantity) : null;
  const preview = previewAdjustment(item, reason, error ? 0 : quantity || 0);
  const isCorrection = reason === "correction";

  async function onFinish(values: FormValues) {
    if (!values.quantity) return;
    try {
      await adjust.mutateAsync({
        itemId: item.id,
        reason: values.reason,
        quantity: values.quantity,
        notes: values.notes,
      });
      message.success("Stock updated");
      onClose();
    } catch (err) {
      message.error(friendlyError(err, { "23514": "That change would leave stock below zero." }));
    }
  }

  return (
    <Modal
      title={`Adjust stock · ${item.name}`}
      open
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Save adjustment"
      okButtonProps={{ loading: adjust.isPending, disabled: Boolean(error) }}
      width={560}
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        initialValues={{ reason: "purchase", quantity: null }}
        onFinish={onFinish}
        onValuesChange={(changed) => {
          // Signed numbers only make sense for corrections
          if (changed.reason && changed.reason !== "correction") {
            const q = form.getFieldValue("quantity");
            if (q && q < 0) form.setFieldValue("quantity", Math.abs(q));
          }
        }}
      >
        <Form.Item name="reason" label="What happened?">
          <Radio.Group
            orientation="vertical"
            options={REASON_ORDER.map((r) => ({
              value: r,
              label: (
                <span>
                  <Tag color={ADJUSTMENT_REASONS[r].color} variant="filled">
                    {ADJUSTMENT_REASONS[r].label}
                  </Tag>
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    {ADJUSTMENT_REASONS[r].description}
                  </Typography.Text>
                </span>
              ),
            }))}
          />
        </Form.Item>

        <Form.Item
          name="quantity"
          label={isCorrection ? "Change (+ to add, − to remove)" : "Quantity"}
          validateStatus={error ? "error" : undefined}
          help={error ?? undefined}
          rules={[{ required: true, message: "Enter a quantity" }]}
        >
          <InputNumber<number>
            min={isCorrection ? -item.total_quantity : 1}
            precision={0}
            style={{ width: "100%" }}
            suffix="units"
            inputMode="numeric"
            autoFocus
          />
        </Form.Item>

        <Form.Item name="notes" label="Notes">
          <Input.TextArea
            autoSize={{ minRows: 2, maxRows: 4 }}
            placeholder="e.g. Supplier, booking no., who checked it…"
          />
        </Form.Item>
      </Form>

      <Alert
        type="info"
        showIcon={false}
        title={
          <Descriptions
            size="small"
            column={3}
            layout="vertical"
            items={[
              {
                key: "total",
                label: "Total",
                children: <Change from={item.total_quantity} to={preview.total} />,
              },
              {
                key: "repair",
                label: "Under repair",
                children: <Change from={item.under_repair_quantity} to={preview.repair} />,
              },
              {
                key: "usable",
                label: "Usable",
                children: <Change from={usableQuantity(item)} to={preview.usable} />,
              },
            ]}
          />
        }
      />
    </Modal>
  );
}
