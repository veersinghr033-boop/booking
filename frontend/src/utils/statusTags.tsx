import React from 'react';
import { Tag } from 'antd';

export const getBookingStatusTag = (status: string) => {
  switch (status) {
    case 'Confirmed':
      return <Tag color="success" className="font-bold m-0">CONFIRMED</Tag>;
    case 'Pending':
      return <Tag color="warning" className="font-bold m-0">PENDING APPROVAL</Tag>;
    case 'Approved':
      return <Tag color="processing" className="font-bold m-0">AWAITING PAYMENT</Tag>;
    case 'CheckedIn':
      return <Tag color="blue" className="font-bold m-0">CHECKED IN</Tag>;
    case 'Completed':
      return <Tag color="cyan" className="font-bold m-0">COMPLETED</Tag>;
    case 'Cancelled':
      return <Tag color="error" className="font-bold m-0">CANCELLED</Tag>;
    case 'Rejected':
      return <Tag color="default" className="font-bold m-0">DECLINED</Tag>;
    default:
      return <Tag className="font-bold m-0">{status}</Tag>;
  }
};

export const getHostelStatusTag = (status: string) => {
  switch (status) {
    case 'approved':
      return <Tag color="success" className="font-bold m-0">APPROVED</Tag>;
    case 'pending':
      return <Tag color="warning" className="font-bold m-0">PENDING</Tag>;
    case 'rejected':
      return <Tag color="error" className="font-bold m-0">REJECTED</Tag>;
    default:
      return <Tag className="font-bold m-0">{status.toUpperCase()}</Tag>;
  }
};
