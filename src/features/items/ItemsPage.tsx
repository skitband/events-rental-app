"use client";

import { PlusOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import {
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  FloatButton,
  Input,
  Result,
  Row,
  Segmented,
  Select,
  Skeleton,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  theme,
  type TableProps,
} from "antd";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { useIsMobile } from "@/hooks/useIsMobile";
import { formatMoney } from "@/lib/money";
import { friendlyError } from "@/lib/supabase/errors";

import { AdjustStockModal } from "./AdjustStockModal";
import { useItems } from "./api";
import { ItemActionsMenu } from "./ItemActionsMenu";
import { ItemFormDrawer } from "./ItemFormDrawer";
import { StockBar } from "./StockBar";
import type { Item, ItemStatusFilter } from "./types";
import { usableQuantity } from "./types";

const NO_CATEGORY = "__none__";

export function ItemsPage() {
  const isMobile = useIsMobile();
  const { token } = theme.useToken();
  const items = useItems();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | undefined>();
  const [status, setStatus] = useState<ItemStatusFilter>("active");
  const [formState, setFormState] = useState<{ open: boolean; item: Item | null }>({
    open: false,
    item: null,
  });
  const [adjusting, setAdjusting] = useState<Item | null>(null);

  const all = useMemo(() => items.data ?? [], [items.data]);

  const categories = useMemo(
    () =>
      [...new Set(all.map((i) => i.category).filter((c): c is string => Boolean(c)))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [all],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((i) => {
      if (status === "active" && !i.is_active) return false;
      if (status === "inactive" && i.is_active) return false;
      if (category === NO_CATEGORY && i.category) return false;
      if (category && category !== NO_CATEGORY && i.category !== category) return false;
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        (i.category ?? "").toLowerCase().includes(q) ||
        (i.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [all, search, category, status]);

  const stats = useMemo(() => {
    const active = all.filter((i) => i.is_active);
    return {
      types: active.length,
      total: active.reduce((s, i) => s + i.total_quantity, 0),
      usable: active.reduce((s, i) => s + usableQuantity(i), 0),
      repair: active.reduce((s, i) => s + i.under_repair_quantity, 0),
    };
  }, [all]);

  const openCreate = () => setFormState({ open: true, item: null });
  const openEdit = (item: Item) => setFormState({ open: true, item });

  const columns: TableProps<Item>["columns"] = [
    {
      title: "Item",
      dataIndex: "name",
      sorter: (a, b) => a.name.localeCompare(b.name),
      defaultSortOrder: "ascend",
      render: (_, item) => (
        <Flex vertical gap={2}>
          <Link href={`/items/${item.id}`} style={{ fontWeight: 600 }}>
            {item.name}
          </Link>
          {item.description && (
            <Typography.Text type="secondary" ellipsis style={{ maxWidth: 320, fontSize: 12 }}>
              {item.description}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      width: 160,
      sorter: (a, b) => (a.category ?? "").localeCompare(b.category ?? ""),
      render: (c: string | null) =>
        c ? <Tag>{c}</Tag> : <Typography.Text type="secondary">—</Typography.Text>,
    },
    {
      title: "Daily rate",
      dataIndex: "daily_rate",
      align: "right",
      width: 130,
      sorter: (a, b) => a.daily_rate - b.daily_rate,
      render: (v: number) => formatMoney(v),
    },
    {
      title: "Stock (usable / total)",
      key: "stock",
      width: 220,
      sorter: (a, b) => usableQuantity(a) - usableQuantity(b),
      render: (_, item) => <StockBar item={item} />,
    },
    {
      title: "Status",
      dataIndex: "is_active",
      width: 110,
      render: (active: boolean) =>
        active ? <Badge status="success" text="Active" /> : <Badge status="default" text="Inactive" />,
    },
    {
      key: "actions",
      width: 56,
      align: "center",
      render: (_, item) => (
        <ItemActionsMenu item={item} onEdit={openEdit} onAdjust={setAdjusting} />
      ),
    },
  ];

  const filters = (
    <Flex gap={8} wrap align="center">
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Search items"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: isMobile ? "100%" : 240 }}
      />
      <Select
        allowClear
        placeholder="All categories"
        value={category}
        onChange={setCategory}
        style={{ width: isMobile ? "100%" : 200 }}
        options={[
          ...categories.map((c) => ({ value: c, label: c })),
          { value: NO_CATEGORY, label: "Uncategorized" },
        ]}
      />
      <Segmented<ItemStatusFilter>
        value={status}
        onChange={setStatus}
        block={isMobile}
        style={isMobile ? { width: "100%" } : undefined}
        options={[
          { label: "Active", value: "active" },
          { label: "Inactive", value: "inactive" },
          { label: "All", value: "all" },
        ]}
      />
    </Flex>
  );

  let body: ReactNode;
  if (items.isPending) {
    body = <Skeleton active paragraph={{ rows: 6 }} />;
  } else if (items.isError) {
    body = (
      <Result
        status="error"
        title="Couldn't load inventory"
        subTitle={friendlyError(items.error)}
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => items.refetch()}>
            Try again
          </Button>
        }
      />
    );
  } else if (all.length === 0) {
    body = (
      <Empty description="No items yet. Add your chairs, tables and other rentals to get started.">
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Add your first item
        </Button>
      </Empty>
    );
  } else if (isMobile) {
    body =
      filtered.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No items match your filters" />
      ) : (
        <Flex vertical gap={12}>
          {filtered.map((item) => (
            <Card
              key={item.id}
              size="small"
              title={
                <Link href={`/items/${item.id}`} style={{ fontWeight: 600 }}>
                  {item.name}
                </Link>
              }
              extra={<ItemActionsMenu item={item} onEdit={openEdit} onAdjust={setAdjusting} />}
            >
              <Flex vertical gap={10}>
                <Flex justify="space-between" align="center" wrap gap={8}>
                  <Space size={4} wrap>
                    {item.category && <Tag>{item.category}</Tag>}
                    {!item.is_active && <Tag color="default">Inactive</Tag>}
                  </Space>
                  <Typography.Text strong>{formatMoney(item.daily_rate)}/day</Typography.Text>
                </Flex>
                <StockBar item={item} compact />
              </Flex>
            </Card>
          ))}
        </Flex>
      );
  } else {
    body = (
      <Table<Item>
        rowKey="id"
        columns={columns}
        dataSource={filtered}
        size="middle"
        pagination={{ pageSize: 20, hideOnSinglePage: true, showSizeChanger: false }}
        scroll={{ x: 860 }}
        locale={{
          emptyText: (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No items match your filters" />
          ),
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Inventory"
        extra={
          !isMobile && (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Add item
            </Button>
          )
        }
      />

      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        {[
          { title: "Item types", value: stats.types },
          { title: "Total units", value: stats.total },
          { title: "Usable units", value: stats.usable, color: token.colorSuccess },
          {
            title: "Under repair",
            value: stats.repair,
            color: stats.repair ? token.colorWarning : undefined,
          },
        ].map((s) => (
          <Col key={s.title} xs={12} md={6}>
            <Card size="small">
              <Statistic
                title={s.title}
                value={s.value}
                loading={items.isPending}
                styles={{ content: { color: s.color } }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Card styles={{ body: { padding: isMobile ? 12 : 16 } }}>
        <Flex vertical gap={16}>
          {filters}
          {body}
        </Flex>
      </Card>

      {isMobile && (
        <FloatButton
          type="primary"
          icon={<PlusOutlined />}
          tooltip="Add item"
          onClick={openCreate}
          style={{ insetInlineEnd: 20, insetBlockEnd: 24 }}
        />
      )}

      <ItemFormDrawer
        open={formState.open}
        item={formState.item}
        categories={categories}
        onClose={() => setFormState((s) => ({ ...s, open: false }))}
      />
      {adjusting && (
        <AdjustStockModal
          // Fresh form per item
          key={adjusting.id}
          item={all.find((i) => i.id === adjusting.id) ?? adjusting}
          onClose={() => setAdjusting(null)}
        />
      )}
    </>
  );
}
