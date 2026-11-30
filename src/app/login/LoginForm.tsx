"use client";

import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Flex, Form, Input, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

type LoginValues = { email: string; password: string };

// Only allow same-site relative paths to prevent open redirects.
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onFinish(values: LoginValues) {
    setSubmitting(true);
    setError(null);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword(values);

    if (signInError) {
      setError(signInError.message);
      setSubmitting(false);
      return;
    }

    // Read at submit time so the page can be fully prerendered.
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(safeNext(next));
    router.refresh();
  }

  return (
    <Card
      style={{ width: "100%", maxWidth: 440, boxShadow: "0 8px 24px rgba(6, 6, 7, 0.24)" }}
      styles={{ body: { padding: 32 } }}
    >
      <Flex vertical align="center" gap={4} style={{ marginBottom: 20, textAlign: "center" }}>
        <span className="brand-tile">RM</span>
        <Typography.Title level={3} style={{ margin: "12px 0 0" }}>
          Welcome back!
        </Typography.Title>
        <Typography.Text type="secondary">Sign in to Rental Manager</Typography.Text>
      </Flex>

      {error && <Alert type="error" title={error} showIcon style={{ marginBottom: 16 }} />}

      <Form<LoginValues> layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item
          name="email"
          label="Email"
          rules={[{ required: true, type: "email", message: "Enter a valid email" }]}
        >
          <Input prefix={<MailOutlined />} autoComplete="email" size="large" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true, message: "Enter your password" }]}
        >
          <Input.Password prefix={<LockOutlined />} autoComplete="current-password" size="large" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block size="large" loading={submitting}>
          Log in
        </Button>
      </Form>
    </Card>
  );
}
