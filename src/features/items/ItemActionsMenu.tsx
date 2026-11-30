"use client";

import {
  DeleteOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  MoreOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { App, Button, Dropdown, type MenuProps } from "antd";

import { friendlyError } from "@/lib/supabase/errors";

import { useDeleteItem, useUpdateItem } from "./api";
import type { Item } from "./types";

export function ItemActionsMenu({
  item,
  onEdit,
  onAdjust,
  onDeleted,
  showPrimary = true,
}: {
  item: Item;
  onEdit: (item: Item) => void;
  onAdjust: (item: Item) => void;
  onDeleted?: () => void;
  /** Include Edit / Adjust stock in the menu (off when shown as buttons). */
  showPrimary?: boolean;
}) {
  const { message, modal } = App.useApp();
  const update = useUpdateItem();
  const remove = useDeleteItem();

  async function toggleActive() {
    try {
      await update.mutateAsync({ id: item.id, values: { is_active: !item.is_active } });
      message.success(item.is_active ? `${item.name} deactivated` : `${item.name} activated`);
    } catch (err) {
      message.error(friendlyError(err));
    }
  }

  function confirmDelete() {
    modal.confirm({
      title: `Delete ${item.name}?`,
      content:
        "This removes the item and its stock history. Items already used in bookings can't be deleted; deactivate them instead.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await remove.mutateAsync(item.id);
          message.success("Item deleted");
          onDeleted?.();
        } catch (err) {
          message.error(
            friendlyError(err, {
              "23503": "This item is used in bookings. Deactivate it instead.",
            }),
          );
        }
      },
    });
  }

  const items: MenuProps["items"] = [
    ...(showPrimary
      ? [
          { key: "edit", icon: <EditOutlined />, label: "Edit", onClick: () => onEdit(item) },
          {
            key: "adjust",
            icon: <SwapOutlined />,
            label: "Adjust stock",
            onClick: () => onAdjust(item),
          },
          { type: "divider" as const },
        ]
      : []),
    {
      key: "toggle",
      icon: item.is_active ? <EyeInvisibleOutlined /> : <EyeOutlined />,
      label: item.is_active ? "Deactivate" : "Activate",
      onClick: toggleActive,
    },
    {
      key: "delete",
      icon: <DeleteOutlined />,
      label: "Delete",
      danger: true,
      onClick: confirmDelete,
    },
  ];

  return (
    <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
      <Button
        type="text"
        icon={<MoreOutlined />}
        aria-label={`Actions for ${item.name}`}
        loading={update.isPending || remove.isPending}
      />
    </Dropdown>
  );
}
