import React, { useEffect, useRef, useState } from 'react';
import { Button, Form, Input, InputNumber, message, Modal, Select } from 'antd';
import { Upload } from 'lucide-react';
import { Room } from '../../types';

interface RoomFormModalProps {
  open: boolean;
  editingRoom: Room | null;
  hostelAmenities: string[];
  saving: boolean;
  onCancel: () => void;
  onSubmit: (values: any) => void;
}

export const RoomFormModal: React.FC<RoomFormModalProps> = ({
  open,
  editingRoom,
  hostelAmenities,
  saving,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();
  const [mainImage, setMainImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const mainImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setMainImage(null);
    if (editingRoom) {
      form.setFieldsValue({
        roomNumber: editingRoom.roomNumber,
        floor: editingRoom.floor,
        roomType: editingRoom.roomType,
        capacity: editingRoom.capacity,
        pricePerMonth: editingRoom.pricePerMonth,
        amenities: editingRoom.amenities,
        description: editingRoom.description,
        status: editingRoom.status,
      });
      return;
    }

    form.resetFields();
    form.setFieldsValue({
      floor: 1,
      roomType: 'Double',
      capacity: 2,
      pricePerMonth: 8000,
      status: 'available',
      amenities: [],
    });
  }, [editingRoom, form, open]);

  useEffect(() => {
    if (!mainImage) {
      setImagePreview(null);
      return;
    }

    const previewUrl = URL.createObjectURL(mainImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [mainImage]);

  const handleMainImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      message.error('Choose a JPG, PNG, or WebP image');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      message.error('Image must be 5 MB or smaller');
      return;
    }

    setMainImage(file);
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
      width={560}
      centered
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values) => onSubmit({ ...values, mainImage })}
        className="pt-2"
      >
        <div className="grid grid-cols-2 gap-3">
          <Form.Item
            name="roomNumber"
            label="Room Number / Identifier"
            rules={[{ required: true, message: 'Room number required' }]}
          >
            <Input placeholder="e.g. 101, A-204" />
          </Form.Item>
          <Form.Item name="floor" label="Floor Number">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Form.Item name="roomType" label="Room Sharing Type" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'Single', label: 'Single Private' },
                { value: 'Double', label: 'Double Sharing' },
                { value: 'Triple', label: 'Triple Sharing' },
                { value: 'Dormitory', label: 'Dormitory' },
              ]}
            />
          </Form.Item>
          <Form.Item name="capacity" label="Total Beds / Capacity" rules={[{ required: true }]}>
            <InputNumber min={1} max={10} className="w-full" />
          </Form.Item>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Form.Item name="pricePerMonth" label="Price Per Month per Bed (₹)" rules={[{ required: true }]}>
            <InputNumber min={1000} step={500} className="w-full" />
          </Form.Item>
          <p className="self-center text-xs text-slate-500">
            Daily rent is calculated from the actual number of days in each booking month.
          </p>
        </div>

        <Form.Item
          name="status"
          label="Availability Status"
          extra="Fully Occupied blocks all bookings until the room is set back to Available."
        >
          <Select
            options={[
              { value: 'available', label: 'Available for Booking' },
              { value: 'occupied', label: 'Fully Occupied' },
              { value: 'maintenance', label: 'Under Maintenance' },
            ]}
          />
        </Form.Item>

        <Form.Item
          name="amenities"
          label="Room Amenities"
          extra="Choose only amenities already listed for this hostel."
          rules={[
            {
              validator: (_, value: string[] = []) => {
                const availableAmenities = new Set(
                  hostelAmenities.map((amenity) => amenity.toLowerCase())
                );
                const unlistedAmenities = value.filter(
                  (amenity) => !availableAmenities.has(amenity.toLowerCase())
                );

                return unlistedAmenities.length === 0
                  ? Promise.resolve()
                  : Promise.reject(
                      new Error(
                        `Remove or add these to hostel amenities first: ${unlistedAmenities.join(', ')}`
                      )
                    );
              },
            },
          ]}
        >
          <Select
            mode="multiple"
            placeholder="Select hostel amenities"
            options={hostelAmenities.map((amenity) => ({ value: amenity, label: amenity }))}
          />
        </Form.Item>

        <Form.Item name="description" label="Short Description">
          <Input.TextArea rows={2} placeholder="Ventilation, lighting, storage details..." />
        </Form.Item>

        <div className="mb-4 rounded-xl border border-slate-200 p-3">
          <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-700">Room Main Photo</p>
              <p className="text-xs text-slate-500">Used as the cover image for this room</p>
            </div>
            <div className="shrink-0">
              <Button
                icon={<Upload className="w-4 h-4" />}
                onClick={() => mainImageInputRef.current?.click()}
                disabled={saving}
                className="shrink-0"
              >
                {mainImage ? 'Change Photo' : 'Choose Photo'}
              </Button>
              <input
                ref={mainImageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleMainImageChange}
                disabled={saving}
                style={{ display: 'none' }}
              />
            </div>
          </div>
          {imagePreview || editingRoom?.images?.[0] ? (
            <img
              src={imagePreview || editingRoom?.images?.[0]}
              alt={`Room ${editingRoom?.roomNumber || ''} main photo`}
              className="w-full max-h-40 rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-28 items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">
              No main photo selected
            </div>
          )}
          {mainImage && <p className="mt-1 truncate text-xs text-slate-500">{mainImage.name}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={saving} className="bg-indigo-600">
            Save Room
          </Button>
        </div>
      </Form>
    </Modal>
  );
};
