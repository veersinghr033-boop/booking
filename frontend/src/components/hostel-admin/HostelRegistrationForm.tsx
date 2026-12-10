import React from 'react';
import { Alert, Button, Form, Input, Select } from 'antd';
import { Building2 } from 'lucide-react';
import { HostelFormValues } from '../../types';
import { HostelLocationPicker } from '../HostelLocationPicker';

interface HostelRegistrationFormProps {
  phone?: string;
  email?: string;
  submitting: boolean;
  onSubmit: (values: HostelFormValues) => void;
}

export const HostelRegistrationForm: React.FC<HostelRegistrationFormProps> = ({
  phone,
  email,
  submitting,
  onSubmit,
}) => {
  const [form] = Form.useForm();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <Building2 className="w-6 h-6 text-indigo-600" />
          <h1 className="text-2xl font-black text-slate-900">Register Your Hostel</h1>
        </div>
        <p className="text-sm text-slate-600 mb-5">
          Enter your hostel details. They will be saved as a pending request and published after Super Admin approval.
        </p>
        <Alert
          type="info"
          showIcon
          message="Approval required"
          description="Your hostel will not appear in public listings until it is approved."
          className="mb-6"
        />

        <Form
          form={form}
          layout="vertical"
          onFinish={onSubmit}
          initialValues={{ genderType: 'coed', coordinates: null }}
        >
          <Form.Item
            label="Hostel Name"
            name="name"
            rules={[{ required: true, message: 'Please enter the hostel name' }]}
          >
            <Input placeholder="e.g. Green Valley Hostel" />
          </Form.Item>
          <Form.Item
            label="Description"
            name="description"
            rules={[{ required: true, message: 'Please describe your hostel' }]}
          >
            <Input.TextArea rows={4} placeholder="Describe the facilities and accommodation" />
          </Form.Item>
          <Form.Item
            label="Street Address"
            name="address"
            rules={[{ required: true, message: 'Please enter the hostel address' }]}
          >
            <Input />
          </Form.Item>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Form.Item
              label="City"
              name="city"
              rules={[{ required: true, message: 'Please enter the city' }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              label="State"
              name="state"
              rules={[{ required: true, message: 'Please enter the state' }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              label="Pincode"
              name="pincode"
              rules={[{ required: true, message: 'Please enter the pincode' }]}
            >
              <Input />
            </Form.Item>
          </div>
          <Form.Item name="coordinates" label="Map Location">
            <HostelLocationPicker />
          </Form.Item>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Form.Item label="Hostel Type" name="genderType">
              <Select
                options={[
                  { value: 'boys', label: 'Boys' },
                  { value: 'girls', label: 'Girls' },
                  { value: 'coed', label: 'Co-ed' },
                ]}
              />
            </Form.Item>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Form.Item label="Contact Phone" name="contactPhone">
              <Input placeholder={phone || 'Phone number'} />
            </Form.Item>
            <Form.Item label="Contact Email" name="contactEmail">
              <Input type="email" placeholder={email || 'Email address'} />
            </Form.Item>
          </div>
          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            className="rounded-xl bg-indigo-600 font-bold"
          >
            Submit for Approval
          </Button>
        </Form>
      </div>
    </div>
  );
};
