import React, { useEffect } from 'react';
import { Button, Form, Input, InputNumber, Modal, Select } from 'antd';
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

  useEffect(() => {
    if (!open) return;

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

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
      width={560}
      centered
    >
      <Form form={form} layout="vertical" onFinish={onSubmit} className="pt-2">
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
