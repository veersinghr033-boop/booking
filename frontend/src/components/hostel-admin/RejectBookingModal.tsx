import React from 'react';
import { Input, Modal } from 'antd';

interface RejectBookingModalProps {
  open: boolean;
  reason: string;
  onReasonChange: (reason: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export const RejectBookingModal: React.FC<RejectBookingModalProps> = ({
  open,
  reason,
  onReasonChange,
  onCancel,
  onSubmit,
}) => (
  <Modal
    open={open}
    onCancel={onCancel}
    title="Decline Booking Request"
    onOk={onSubmit}
    okText="Decline Booking"
    okButtonProps={{ danger: true, disabled: !reason.trim() }}
  >
    <p className="text-xs text-slate-500 mb-3">
      Please provide a reason to notify the student why their booking could not be accommodated:
    </p>
    <Input.TextArea
      rows={3}
      value={reason}
      onChange={(event) => onReasonChange(event.target.value)}
      placeholder="e.g. Room undergoing unexpected maintenance, or gender category mismatch..."
    />
  </Modal>
);
