import React, { useEffect } from 'react';
import { Button, Form, Input, Modal, Select, Switch } from 'antd';
import { Upload } from 'lucide-react';
import { Hostel, HostelFormValues } from '../../types';
import { HostelLocationPicker } from '../HostelLocationPicker';

interface HostelProfileModalProps {
  open: boolean;
  hostel: Hostel;
  saving: boolean;
  uploadingImages: boolean;
  onCancel: () => void;
  onUploadMainPhoto: () => void;
  onSubmit: (values: HostelFormValues) => void;
}

export const HostelProfileModal: React.FC<HostelProfileModalProps> = ({
  open,
  hostel,
  saving,
  uploadingImages,
  onCancel,
  onUploadMainPhoto,
  onSubmit,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (!open) return;

    form.setFieldsValue({
      name: hostel.name,
      description: hostel.description,
      address: hostel.address,
      city: hostel.city,
      state: hostel.state,
      pincode: hostel.pincode,
      coordinates: {
        latitude: hostel.latitude ?? null,
        longitude: hostel.longitude ?? null,
      },
      genderType: hostel.genderType,
      contactPhone: hostel.contactPhone,
      contactEmail: hostel.contactEmail,
      mealIncluded: hostel.mealIncluded ?? true,
      rules: hostel.rules.join('\n'),
      amenities: hostel.amenities,
    });
  }, [form, hostel, open]);

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      title="Edit Hostel Details & House Rules"
      width={680}
      centered
    >
      <Form form={form} layout="vertical" onFinish={onSubmit} className="pt-2">
        <Form.Item name="name" label="Hostel Name" rules={[{ required: true }]}>
          <Input />
        </Form.Item>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Form.Item name="genderType" label="Gender Category">
            <Select
              options={[
                { value: 'boys', label: 'Boys Only' },
                { value: 'girls', label: 'Girls Only' },
                { value: 'coed', label: 'Co-ed Living' },
              ]}
            />
          </Form.Item>
          <Form.Item name="mealIncluded" label="Meals Included" valuePropName="checked">
            <Switch checkedChildren="Yes" unCheckedChildren="No" />
          </Form.Item>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Form.Item name="contactPhone" label="Contact Phone">
            <Input />
          </Form.Item>
          <Form.Item name="contactEmail" label="Contact Email">
            <Input />
          </Form.Item>
        </div>

        <Form.Item name="address" label="Full Address">
          <Input />
        </Form.Item>

        <Form.Item name="coordinates" label="Map Location">
          <HostelLocationPicker />
        </Form.Item>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Form.Item name="city" label="City">
            <Input />
          </Form.Item>
          <Form.Item name="state" label="State">
            <Input />
          </Form.Item>
          <Form.Item name="pincode" label="Pincode">
            <Input />
          </Form.Item>
        </div>

        <Form.Item name="amenities" label="Hostel Amenities">
          <Select
            mode="tags"
            placeholder="Add hostel amenities"
            options={[
              { value: 'High-Speed WiFi', label: 'High-Speed WiFi' },
              { value: 'Air Conditioning', label: 'Air Conditioning' },
              { value: 'Nutritious Buffet Meals', label: 'Nutritious Buffet Meals' },
              { value: '24/7 CCTV & Security Guard', label: '24/7 CCTV & Security Guard' },
              { value: 'Biometric Keyless Access', label: 'Biometric Keyless Access' },
              { value: 'Power Backup & Inverter', label: 'Power Backup & Inverter' },
              { value: 'Daily Housekeeping', label: 'Daily Housekeeping' },
              { value: 'Gym & Fitness Zone', label: 'Gym & Fitness Zone' },
            ]}
          />
        </Form.Item>

        <Form.Item name="description" label="Hostel Description">
          <Input.TextArea rows={3} />
        </Form.Item>

        <Form.Item name="rules" label="House Rules (One per line)">
          <Input.TextArea rows={3} placeholder="Enter each rule on a new line..." />
        </Form.Item>

        <div className="mb-4 rounded-xl border border-slate-200 p-3">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <p className="text-sm font-medium text-slate-700">Main Hostel Photo</p>
              <p className="text-xs text-slate-500">Shown as the cover photo for your hostel</p>
            </div>
            <Button
              icon={<Upload className="w-4 h-4" />}
              loading={uploadingImages}
              onClick={onUploadMainPhoto}
            >
              Upload Main Photo
            </Button>
          </div>
          {hostel.images[0] ? (
            <img
              src={hostel.images[0]}
              alt={`${hostel.name} main photo`}
              className="w-full max-h-48 rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-36 items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">
              No main photo uploaded
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={saving} className="bg-indigo-600">
            Save Changes
          </Button>
        </div>
      </Form>
    </Modal>
  );
};
