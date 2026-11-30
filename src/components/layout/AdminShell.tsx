"use client";

import {
  AppstoreOutlined,
  BarChartOutlined,
  CalendarOutlined,
  DashboardOutlined,
  FileTextOutlined,
  LogoutOutlined,
  MenuOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Drawer, Layout, Menu, Typography, type MenuProps } from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";
import { createClient } from "@/lib/supabase/client";
import { palette } from "@/lib/theme";
import { useUiStore } from "@/stores/ui-store";

const { Header, Sider, Content } = Layout;

const NAV = [
  { key: "/", icon: <DashboardOutlined />, label: "Dashboard" },
  { key: "/bookings", icon: <FileTextOutlined />, label: "Bookings" },
  { key: "/calendar", icon: <CalendarOutlined />, label: "Calendar" },
  { key: "/items", icon: <AppstoreOutlined />, label: "Inventory" },
  { key: "/customers", icon: <TeamOutlined />, label: "Customers" },
  { key: "/reports", icon: <BarChartOutlined />, label: "Reports" },
  { key: "/settings", icon: <SettingOutlined />, label: "Settings" },
];

function activeKey(pathname: string) {
  if (pathname === "/") return "/";
  return NAV.find((n) => n.key !== "/" && pathname.startsWith(n.key))?.key ?? "/";
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const siderCollapsed = useUiStore((s) => s.siderCollapsed);
  const setSiderCollapsed = useUiStore((s) => s.setSiderCollapsed);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);

  async function signOut() {
    await createClient().auth.signOut();
    queryClient.clear();
    router.replace("/login");
    router.refresh();
  }

  const items: MenuProps["items"] = NAV.map((n) => ({
    key: n.key,
    icon: n.icon,
    label: (
      <Link href={n.key} onClick={() => setMobileNavOpen(false)}>
        {n.label}
      </Link>
    ),
  }));

  const menu = (
    <Menu
      theme="light"
      mode="inline"
      selectedKeys={[activeKey(pathname)]}
      items={items}
      style={{ borderInlineEnd: 0, background: "transparent", fontWeight: 500 }}
    />
  );

  const brand = (collapsed: boolean) => (
    <div
      style={{
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: collapsed ? "center" : "flex-start",
        gap: 10,
        padding: collapsed ? 0 : "0 16px",
        whiteSpace: "nowrap",
        overflow: "hidden",
      }}
    >
      <span
        aria-hidden
        style={{
          width: 36,
          height: 36,
          flex: "none",
          borderRadius: 12,
          background: palette.blurple,
          color: "#fff",
          display: "grid",
          placeItems: "center",
          fontWeight: 700,
          fontSize: 14,
          letterSpacing: 0.5,
        }}
      >
        RM
      </span>
      {!collapsed && (
        <span style={{ color: palette.textHeader, fontWeight: 700, fontSize: 16 }}>
          Rental Manager
        </span>
      )}
    </div>
  );

  return (
    <Layout style={{ minHeight: "100dvh" }}>
      {!isMobile && (
        <Sider
          theme="light"
          collapsible
          collapsed={siderCollapsed}
          onCollapse={setSiderCollapsed}
          width={232}
          style={{
            position: "sticky",
            top: 0,
            height: "100dvh",
            overflow: "auto",
            borderInlineEnd: `1px solid ${palette.divider}`,
          }}
          className="no-print"
        >
          {brand(siderCollapsed)}
          {menu}
        </Sider>
      )}

      {isMobile && (
        <Drawer
          placement="left"
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          size={260}
          closable={false}
          styles={{ body: { padding: 0, background: palette.bgPrimary } }}
        >
          {brand(false)}
          {menu}
        </Drawer>
      )}

      <Layout>
        <Header
          className="no-print"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            gap: 8,
            boxShadow: "0 1px 0 rgba(6, 6, 7, 0.08), 0 1px 2px rgba(6, 6, 7, 0.04)",
          }}
        >
          {isMobile && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
            />
          )}
          <Typography.Text strong style={{ flex: 1 }}>
            {isMobile ? "Rental Manager" : NAV.find((n) => n.key === activeKey(pathname))?.label}
          </Typography.Text>
          <Button icon={<LogoutOutlined />} onClick={signOut}>
            {isMobile ? null : "Sign out"}
          </Button>
        </Header>
        <Content className="app-content" style={{ padding: isMobile ? 12 : 24 }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
