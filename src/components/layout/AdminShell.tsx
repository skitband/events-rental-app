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
import { Button, Drawer, Grid, Layout, Menu, Typography, type MenuProps } from "antd";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { createClient } from "@/lib/supabase/client";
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
  const screens = Grid.useBreakpoint();
  // Until breakpoints are measured on the client, assume desktop.
  const isMobile = screens.md === false;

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
      theme="dark"
      mode="inline"
      selectedKeys={[activeKey(pathname)]}
      items={items}
      style={{ borderInlineEnd: 0 }}
    />
  );

  const brand = (collapsed: boolean) => (
    <div
      style={{
        height: 56,
        display: "flex",
        alignItems: "center",
        padding: "0 20px",
        color: "#fff",
        fontWeight: 600,
        fontSize: 16,
        whiteSpace: "nowrap",
        overflow: "hidden",
      }}
    >
      {collapsed ? "RM" : "Rental Manager"}
    </div>
  );

  return (
    <Layout style={{ minHeight: "100dvh" }}>
      {!isMobile && (
        <Sider
          collapsible
          collapsed={siderCollapsed}
          onCollapse={setSiderCollapsed}
          width={220}
          style={{ position: "sticky", top: 0, height: "100dvh", overflow: "auto" }}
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
          styles={{ body: { padding: 0, background: "#0f172a" } }}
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
            borderBottom: "1px solid #eef0f4",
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
        <Content style={{ padding: isMobile ? 12 : 24 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}
