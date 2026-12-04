import React, { useState } from 'react';
import { Modal, Rate, Input, Button, message } from 'antd';
import { reviewApi } from '../services/api';
import { Star } from 'lucide-react';

interface ReviewModalProps {
  open: boolean;
  hostelId: string;
  hostelName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  open,
  hostelId,
  hostelName,
  onClose,
  onSuccess,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async () => {
    if (!rating) {
      message.error('Please give a star rating');
      return;
    }
    if (!comment.trim()) {
      message.error('Please write a short review comment');
      return;
    }

    try {
      setSubmitting(true);
      const res = await reviewApi.add({ hostelId, rating, comment: comment.trim() });
      if (res.data.success) {
        message.success('Thank you! Your review was submitted successfully.');
        setComment('');
        onSuccess();
        onClose();
      } else {
        message.error(res.data.message || 'Failed to submit review');
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={480}
      centered
      className="rounded-2xl"
    >
      <div className="pt-2">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Write a Review</h3>
            <p className="text-xs text-slate-500">{hostelName}</p>
          </div>
        </div>

        <div className="py-5 space-y-4">
          <div className="text-center py-3 bg-slate-50 rounded-xl">
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">
              Rate Your Experience
            </label>
            <Rate value={rating} onChange={setRating} className="text-2xl text-amber-400" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
              Your Feedback & Experience
            </label>
            <Input.TextArea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others about food quality, internet speed, cleanliness, safety, and warden support..."
              className="rounded-xl"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button onClick={onClose} className="rounded-xl">
            Cancel
          </Button>
          <Button
            type="primary"
            loading={submitting}
            onClick={handleSubmit}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold px-6"
          >
            Submit Review
          </Button>
        </div>
      </div>
    </Modal>
  );
};
