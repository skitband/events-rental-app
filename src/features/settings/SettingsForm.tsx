"use client";

import { UploadOutlined } from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Form,
  Image,
  Input,
  Row,
  Skeleton,
  Space,
  Typography,
  Upload,
} from "antd";

import {
  getLogoUrl,
  useBusinessSettings,
  useUpdateBusinessSettings,
  useUploadLogo,
} from "./api";
import type { BusinessSettingsInput } from "./types";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

export function SettingsForm() {
  const { message } = App.useApp();
  const settings = useBusinessSettings();
  const update = useUpdateBusinessSettings();
  const uploadLogo = useUploadLogo();

  if (settings.isPending) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (settings.isError) {
    return <Alert type="error" showIcon title="Could not load settings" description={settings.error.message} />;
  }

  const logoUrl = getLogoUrl(settings.data.logo_path);

  async function onFinish(values: BusinessSettingsInput) {
    try {
      await update.mutateAsync(values);
      message.success("Settings saved");
    } catch (err) {
      message.error((err as Error).message);
    }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={16}>
        <Card title="Business details">
          <Form<BusinessSettingsInput>
            layout="vertical"
            initialValues={settings.data}
            onFinish={onFinish}
            // Re-mount with fresh values after a save or refetch
            key={settings.data.updated_at}
          >
            <Form.Item
              name="business_name"
              label="Business name"
              rules={[{ required: true, whitespace: true, message: "Business name is required" }]}
            >
              <Input />
            </Form.Item>
            <Form.Item name="address" label="Address">
              <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item name="phone" label="Phone">
                  <Input inputMode="tel" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="email" label="Email" rules={[{ type: "email" }]}>
                  <Input inputMode="email" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item
              name="quotation_terms"
              label="Quotation terms"
              extra="Printed at the bottom of every quotation."
            >
              <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} />
            </Form.Item>
            <Form.Item
              name="invoice_notes"
              label="Invoice / receipt notes"
              extra="e.g. payment instructions, GCash or bank details."
            >
              <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={update.isPending}>
              Save settings
            </Button>
          </Form>
        </Card>
      </Col>

      <Col xs={24} lg={8}>
        <Card title="Logo">
          <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt="Business logo"
                style={{ maxHeight: 120, objectFit: "contain" }}
              />
            ) : (
              <Typography.Text type="secondary">No logo uploaded yet.</Typography.Text>
            )}
            <Upload
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              showUploadList={false}
              beforeUpload={(file) => {
                if (!file.type.startsWith("image/")) {
                  message.error("Please choose an image file");
                  return Upload.LIST_IGNORE;
                }
                if (file.size > MAX_LOGO_BYTES) {
                  message.error("Logo must be 2 MB or smaller");
                  return Upload.LIST_IGNORE;
                }
                return true;
              }}
              customRequest={async ({ file, onSuccess, onError }) => {
                try {
                  await uploadLogo.mutateAsync({
                    file: file as File,
                    previousPath: settings.data.logo_path,
                  });
                  message.success("Logo updated");
                  onSuccess?.({});
                } catch (err) {
                  message.error((err as Error).message);
                  onError?.(err as Error);
                }
              }}
            >
              <Button icon={<UploadOutlined />} loading={uploadLogo.isPending}>
                {logoUrl ? "Replace logo" : "Upload logo"}
              </Button>
            </Upload>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Shown on quotations, invoices and receipts. PNG, JPG, WEBP or SVG up to 2 MB.
            </Typography.Text>
          </Space>
        </Card>
      </Col>
    </Row>
  );
}
