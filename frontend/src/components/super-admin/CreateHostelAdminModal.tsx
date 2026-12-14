import React from "react";
import { Button, Form, FormInstance, Input, Modal } from "antd";

interface CreateHostelAdminModalProps {
  open: boolean;
  form: FormInstance;
  creating: boolean;
  onCancel: () => void;
  onSubmit: (values: any) => void;
}

export const CreateHostelAdminModal: React.FC<CreateHostelAdminModalProps> = ({
  open,
  form,
  creating,
  onCancel,
  onSubmit,
}) => (
  <Modal
    open={open}
    onCancel={onCancel}
    footer={null}
    title="Add New Hostel Admin Account"
    width={480}
    centered
  >
    <Form form={form} layout="vertical" onFinish={onSubmit} className="pt-2">
      <Form.Item
        name="name"
        label="Admin Full Name"
        rules={[{ required: true }]}
      >
        <Input placeholder="e.g. Vikram Malhotra" />
      </Form.Item>
      <Form.Item
        name="email"
        label="Email Address"
        rules={[{ required: true, type: "email" }]}
      >
        <Input placeholder="admin@hostelhub.com" />
      </Form.Item>
      <Form.Item
        name="password"
        label="Temporary Password"
        rules={[{ required: true, min: 6 }]}
      >
        <Input.Password placeholder="Min 6 characters" />
      </Form.Item>
      <Form.Item name="phone" label="Phone Number">
        <Input placeholder="+91 98765 00000" />
      </Form.Item>

      <div className="flex justify-end gap-2 pt-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={creating}
          className="bg-indigo-600"
        >
          Create Admin
        </Button>
      </div>
    </Form>
  </Modal>
);
