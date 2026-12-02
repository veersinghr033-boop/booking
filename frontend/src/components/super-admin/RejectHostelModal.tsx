import React from 'react';
import { Input, Modal } from 'antd';

interface RejectHostelModalProps {
  open: boolean;
  reason: string;
  onReasonChange: (reason: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export const RejectHostelModal: React.FC<RejectHostelModalProps> = ({
  open,
  reason,
  onReasonChange,
  onCancel,
  onSubmit,
}) => (
  <Modal
    open={open}
    onCancel={onCancel}
    title="Decline Hostel Registration"
    onOk={onSubmit}
    okText="Decline Registration"
    okButtonProps={{ danger: true }}
  >
    <p className="text-xs text-slate-500 mb-2">
      State the reason for rejecting this hostel registration request:
    </p>
    <Input.TextArea
      rows={3}
      value={reason}
      onChange={(event) => onReasonChange(event.target.value)}
      placeholder="e.g. Insufficient safety compliance documents or invalid address..."
    />
  </Modal>
);
