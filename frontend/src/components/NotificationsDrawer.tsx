import React, { useEffect, useState } from 'react';
import { Drawer, List, Button, Tag, Empty, Typography, message } from 'antd';
import { Bell, Check, Clock, ExternalLink } from 'lucide-react';
import { notificationApi } from '../services/api';
import { NotificationItem } from '../types';
import { useNavigate } from 'react-router-dom';
import { useLiveRefresh } from '../hooks/useLiveRefresh';

const { Text } = Typography;

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  onRefreshCount: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  onClose,
  onRefreshCount,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchNotifications = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await notificationApi.getAll();
      if (res.data.success) {
        setNotifications(res.data.notifications);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open]);

  useLiveRefresh(() => fetchNotifications(true), 30000, open);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      onRefreshCount();
    } catch (err) {
      message.error('Failed to update notification');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      message.success('All marked as read');
      onRefreshCount();
    } catch (err) {
      message.error('Failed to mark all as read');
    }
  };

  const handleNotificationClick = (item: NotificationItem) => {
    if (!item.isRead) {
      handleMarkAsRead(item._id);
    }
    if (item.link) {
      onClose();
      navigate(item.link);
    }
  };

  const getTypeTag = (type: string) => {
    switch (type) {
      case 'booking':
        return <Tag color="blue">Booking</Tag>;
      case 'payment':
        return <Tag color="green">Payment</Tag>;
      case 'hostel':
        return <Tag color="purple">Hostel</Tag>;
      default:
        return <Tag color="default">System</Tag>;
    }
  };

  return (
    <Drawer
      title={
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600" />
            <span className="font-semibold text-slate-900">Notifications</span>
          </div>
          {notifications.some((n) => !n.isRead) && (
            <Button
              size="small"
              type="text"
              className="text-xs text-indigo-600 font-medium"
              onClick={handleMarkAllRead}
            >
              Mark all as read
            </Button>
          )}
        </div>
      }
      placement="right"
      onClose={onClose}
      open={open}
      width={420}
    >
      <p className="mb-3 text-xs text-slate-400">
        Read notifications are removed after 5 hours.
      </p>
      <List
        loading={loading}
        dataSource={notifications}
        locale={{
          emptyText: <Empty description="No notifications yet" className="my-8" />,
        }}
        renderItem={(item) => (
          <div
            onClick={() => handleNotificationClick(item)}
            className={`p-4 mb-2 rounded-xl border transition-all cursor-pointer ${
              item.isRead
                ? 'bg-white border-slate-100 hover:bg-slate-50'
                : 'bg-indigo-50/50 border-indigo-100 hover:bg-indigo-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <span className="font-semibold text-slate-800 text-sm">{item.title}</span>
              {getTypeTag(item.type)}
            </div>
            <p className="text-slate-600 text-xs leading-relaxed mb-2">{item.message}</p>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(item.createdAt).toLocaleDateString()}
              </span>
              {!item.isRead && (
                <span className="text-indigo-600 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
                  Unread
                </span>
              )}
            </div>
          </div>
        )}
      />
    </Drawer>
  );
};
