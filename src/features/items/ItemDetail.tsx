"use client";

import { EditOutlined, ReloadOutlined, SwapOutlined } from "@ant-design/icons";
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Flex,
  Progress,
  Result,
  Row,
  Skeleton,
  Space,
  Statistic,
  Table,
  Tag,
  Timeline,
  Typography,
  theme,
  type TableProps,
} from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { friendlyError, isNotFound } from "@/lib/supabase/errors";

import { AdjustStockModal } from "./AdjustStockModal";
import { useItem, useItems, useStockAdjustments } from "./api";
import { ADJUSTMENT_REASONS } from "./constants";
import { ItemActionsMenu } from "./ItemActionsMenu";
import { ItemFormDrawer } from "./ItemFormDrawer";
import type { StockAdjustment } from "./types";
import { usableQuantity } from "./types";

function SignedQty({ value }: { value: number }) {
  return (
    <Typography.Text strong type={value < 0 ? "danger" : "success"}>
      {value > 0 ? `+${value}` : value}
    </Typography.Text>
  );
}

const TIMELINE_COLORS: Record<string, string> = {
  green: "green",
  orange: "orange",
  blue: "blue",
  red: "red",
  purple: "purple",
  default: "gray",
};

export function ItemDetail({ id }: { id: string }) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { token } = theme.useToken();
  const item = useItem(id);
  const history = useStockAdjustments(id);
  const allItems = useItems();
  const [editing, setEditing] = useState(false);
  const [adjusting, setAdjusting] = useState(false);

  const breadcrumb = (
    <Breadcrumb
      style={{ marginBottom: 12 }}
      items={[
        { title: <Link href="/items">Inventory</Link> },
        { title: item.data?.name ?? "Item" },
      ]}
    />
  );

  if (item.isPending) {
    return (
      <>
        {breadcrumb}
        <Card>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </>
    );
  }

  if (item.isError) {
    return (
      <>
        {breadcrumb}
        <Card>
          {isNotFound(item.error) ? (
            <Result
              status="404"
              title="Item not found"
              subTitle="It may have been deleted."
              extra={
                <Button type="primary" onClick={() => router.push("/items")}>
                  Back to inventory
                </Button>
              }
            />
          ) : (
            <Result
              status="error"
              title="Couldn't load this item"
              subTitle={friendlyError(item.error)}
              extra={
                <Button icon={<ReloadOutlined />} onClick={() => item.refetch()}>
                  Try again
                </Button>
              }
            />
          )}
        </Card>
      </>
    );
  }

  const data = item.data;
  const usable = usableQuantity(data);
  const percent = data.total_quantity ? Math.round((usable / data.total_quantity) * 100) : 0;
  const categories = [
    ...new Set((allItems.data ?? []).map((i) => i.category).filter((c): c is string => Boolean(c))),
  ].sort((a, b) => a.localeCompare(b));

  const historyColumns: TableProps<StockAdjustment>["columns"] = [
    {
      title: "Date",
      dataIndex: "created_at",
      width: 190,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: "Reason",
      dataIndex: "reason",
      width: 170,
      render: (r: StockAdjustment["reason"]) => (
        <Tag color={ADJUSTMENT_REASONS[r].color}>{ADJUSTMENT_REASONS[r].label}</Tag>
      ),
    },
    {
      title: "Change",
      dataIndex: "quantity",
      align: "right",
      width: 100,
      render: (q: number, row) => (
        <Space size={4}>
          <SignedQty value={q} />
          {ADJUSTMENT_REASONS[row.reason].affects === "repair" && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              repair
            </Typography.Text>
          )}
        </Space>
      ),
    },
    {
      title: "Notes",
      dataIndex: "notes",
      render: (n: string | null) => n || <Typography.Text type="secondary">—</Typography.Text>,
    },
  ];

  let historyBody: ReactNode;
  if (history.isPending) {
    historyBody = <Skeleton active />;
  } else if (history.isError) {
    historyBody = (
      <Result status="warning" subTitle={friendlyError(history.error)} style={{ padding: 16 }} />
    );
  } else if (history.data.length === 0) {
    historyBody = (
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No stock changes recorded yet" />
    );
  } else if (isMobile) {
    historyBody = (
      <Timeline
        items={history.data.map((h) => ({
          key: h.id,
          color: TIMELINE_COLORS[ADJUSTMENT_REASONS[h.reason].color] ?? "gray",
          title: (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {formatDateTime(h.created_at)}
            </Typography.Text>
          ),
          content: (
            <Flex vertical gap={2}>
              <Space size={6} wrap>
                <Tag color={ADJUSTMENT_REASONS[h.reason].color}>
                  {ADJUSTMENT_REASONS[h.reason].label}
                </Tag>
                <SignedQty value={h.quantity} />
              </Space>
              {h.notes && <Typography.Text type="secondary">{h.notes}</Typography.Text>}
            </Flex>
          ),
        }))}
      />
    );
  } else {
    historyBody = (
      <Table<StockAdjustment>
        rowKey="id"
        size="small"
        columns={historyColumns}
        dataSource={history.data}
        pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
        scroll={{ x: 640 }}
      />
    );
  }

  return (
    <>
      {breadcrumb}

      <div className="page-header">
        <Flex align="center" gap={8} wrap>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.name}
          </Typography.Title>
          {data.is_active ? <Tag color="success">Active</Tag> : <Tag>Inactive</Tag>}
        </Flex>
        <Space wrap>
          <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button type="primary" icon={<SwapOutlined />} onClick={() => setAdjusting(true)}>
            Adjust stock
          </Button>
          <ItemActionsMenu
            item={data}
            showPrimary={false}
            onEdit={() => setEditing(true)}
            onAdjust={() => setAdjusting(true)}
            onDeleted={() => router.replace("/items")}
          />
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title="Stock" style={{ height: "100%" }}>
            <Flex align="center" gap={24} wrap justify="space-around">
              <Progress
                type="dashboard"
                percent={percent}
                format={() => (
                  <Flex vertical align="center">
                    <span>{usable}</span>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      usable
                    </Typography.Text>
                  </Flex>
                )}
                strokeColor={percent < 50 ? token.colorWarning : undefined}
              />
              <Flex vertical gap={12}>
                <Statistic title="Total owned" value={data.total_quantity} />
                <Statistic
                  title="Under repair"
                  value={data.under_repair_quantity}
                  styles={{
                    content: {
                      color: data.under_repair_quantity ? token.colorWarning : undefined,
                    },
                  }}
                />
              </Flex>
            </Flex>
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card title="Details" style={{ height: "100%" }}>
            <Descriptions
              column={{ xs: 1, sm: 2 }}
              size="small"
              items={[
                {
                  key: "category",
                  label: "Category",
                  children: data.category ? <Tag>{data.category}</Tag> : "—",
                },
                {
                  key: "rate",
                  label: "Daily rate",
                  children: <Typography.Text strong>{formatMoney(data.daily_rate)}</Typography.Text>,
                },
                { key: "created", label: "Added", children: formatDateTime(data.created_at) },
                { key: "updated", label: "Last updated", children: formatDateTime(data.updated_at) },
                {
                  key: "description",
                  label: "Description",
                  span: "filled",
                  children: data.description || "—",
                },
              ]}
            />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Stock history">{historyBody}</Card>
        </Col>
      </Row>

      <ItemFormDrawer
        open={editing}
        item={data}
        categories={categories}
        onClose={() => setEditing(false)}
      />
      {adjusting && <AdjustStockModal item={data} onClose={() => setAdjusting(false)} />}
    </>
  );
}
