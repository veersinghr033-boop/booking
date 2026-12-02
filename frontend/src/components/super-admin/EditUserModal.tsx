import React from 'react';
import { Button, Form, FormInstance, Input, Modal, Select } from 'antd';
import { User } from '../../types';

interface EditUserModalProps {
  open: boolean;
  user: User | null;
  form: FormInstance;
  saving: boolean;
  onModalCancel: () => void;
  onCancelButton: () => void;
  onSubmit: (values: any) => void;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  open,
  user,
  form,
  saving,
  onModalCancel,
  onCancelButton,
  onSubmit,
}) => (
  <Modal
    open={open}
    onCancel={onModalCancel}
    footer={null}
    title={`Edit User · ${user?.name || ''}`}
    width={480}
    centered
  >
    <Form form={form} layout="vertical" onFinish={onSubmit} className="pt-2">
      <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
      <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
        <Input />
      </Form.Item>
      <Form.Item name="phone" label="Phone Number">
        <Input />
      </Form.Item>
      <Form.Item name="role" label="Account Role" rules={[{ required: true }]}>
        <Select
          options={[
            { value: 'student', label: 'Student' },
            { value: 'hosteladmin', label: 'Hostel Admin' },
            { value: 'superadmin', label: 'Super Admin' },
          ]}
        />
      </Form.Item>
      <div className="flex justify-end gap-2 pt-2">
        <Button onClick={onCancelButton}>Cancel</Button>
        <Button type="primary" htmlType="submit" loading={saving} className="bg-indigo-600">
          Save Changes
        </Button>
      </div>
    </Form>
  </Modal>
);
