import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { Modal, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { Hostel, WishlistItem } from '../types';
import { wishlistApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const useWishlist = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  const busyIdsRef = useRef(new Set<string>());
  const savedIds = useMemo(() => new Set(items.map((item) => item.hostelId)), [items]);

  const refresh = useCallback(async () => {
    if (user?.role !== 'student') {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await wishlistApi.getAll();
      if (response.data.success) {
        setItems(response.data.wishlist);
      }
    } catch {
      message.error('Could not load saved hostels');
    } finally {
      setLoading(false);
    }
  }, [user?._id, user?.role]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const changeWishlist = useCallback(
    async (hostelId: string, shouldSave: boolean, hostel?: Hostel) => {
      if (busyIdsRef.current.has(hostelId)) return;
      busyIdsRef.current.add(hostelId);
      setBusyIds(new Set(busyIdsRef.current));

      const existingItem = items.find((item) => item.hostelId === hostelId);
      setItems((current) =>
        shouldSave
          ? [
              {
                hostelId,
                hostel: hostel || existingItem?.hostel || null,
                available: hostel?.status === 'approved' || existingItem?.available === true,
              },
              ...current.filter((item) => item.hostelId !== hostelId),
            ]
          : current.filter((item) => item.hostelId !== hostelId)
      );

      try {
        const response = shouldSave
          ? await wishlistApi.add(hostelId)
          : await wishlistApi.remove(hostelId);
        if (!response.data.success) {
          throw new Error(response.data.message || 'Could not update saved hostels');
        }
        message.success(shouldSave ? 'Hostel saved' : 'Hostel removed from saved list');
      } catch (error) {
        setItems((current) => {
          if (shouldSave) return current.filter((item) => item.hostelId !== hostelId);
          if (!existingItem || current.some((item) => item.hostelId === hostelId)) return current;
          return [existingItem, ...current];
        });
        const errorMessage = isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message
          : error instanceof Error
          ? error.message
          : undefined;
        message.error(errorMessage || 'Could not update saved hostels');
      } finally {
        busyIdsRef.current.delete(hostelId);
        setBusyIds(new Set(busyIdsRef.current));
      }
    },
    [items]
  );

  const toggleWishlist = useCallback(
    (hostel: Hostel) => {
      if (!user) {
        Modal.confirm({
          title: 'Sign in to save hostels',
          content: 'Create or sign in to a student account to keep a saved-hostel list.',
          okText: 'Sign in',
          cancelText: 'Maybe later',
          onOk: () => navigate('/login'),
        });
        return;
      }
      if (user.role !== 'student') {
        message.info('Only student accounts can save hostels');
        return;
      }
      void changeWishlist(hostel._id, !savedIds.has(hostel._id), hostel);
    },
    [changeWishlist, navigate, savedIds, user]
  );

  const removeSavedHostel = useCallback(
    (hostelId: string) => {
      if (user?.role === 'student') void changeWishlist(hostelId, false);
    },
    [changeWishlist, user?.role]
  );

  return {
    items,
    savedIds,
    busyIds,
    loading,
    refresh,
    toggleWishlist,
    removeSavedHostel,
  };
};
