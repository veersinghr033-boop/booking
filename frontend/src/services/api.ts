import axios, { AxiosRequestConfig } from 'axios';
import { WishlistItem } from '../types';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://booking-murex-three.vercel.app/api'
    : '/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

export const storeAuthTokens = (accessToken?: string, refreshToken?: string) => {
  if (accessToken) {
    localStorage.setItem('token', accessToken);
  }
  if (refreshToken) {
    localStorage.setItem('refreshToken', refreshToken);
  }
};

export const clearAuthStorage = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

let refreshPromise: Promise<string> | null = null;

const requestTokenRefresh = async (): Promise<string> => {
  if (!refreshPromise) {
    const storedRefreshToken = localStorage.getItem('refreshToken');
    refreshPromise = axios
      .post(
        `${API_BASE_URL}/auth/refresh`,
        storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
        { withCredentials: true }
      )
      .then((res) => {
        const newAccessToken = res.data.accessToken || res.data.token;
        const newRefreshToken = res.data.refreshToken;
        if (!newAccessToken) {
          throw new Error('Missing access token in refresh response');
        }
        storeAuthTokens(newAccessToken, newRefreshToken);
        window.dispatchEvent(
          new CustomEvent('auth:token-refreshed', { detail: { token: newAccessToken } })
        );
        return newAccessToken;
      })
      .catch((err) => {
        clearAuthStorage();
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

// Request Interceptor: Attach access token if stored
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Transparently refresh/re-store expired or removed access tokens
api.interceptors.response.use(
  (response) => {
    const updatedAccessToken = response.headers?.['x-new-access-token'];
    if (updatedAccessToken) {
      storeAuthTokens(updatedAccessToken);
      window.dispatchEvent(
        new CustomEvent('auth:token-refreshed', { detail: { token: updatedAccessToken } })
      );
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const isAuthMutation =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/logout');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthMutation) {
      originalRequest._retry = true;

      try {
        const newAccessToken = await requestTokenRefresh();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// Auth Services
export const authApi = {
  login: (data: any) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
  forgotPassword: (data: { email: string }) => api.post('/auth/forgot-password', data),
  resetPassword: (data: { token: string; password: string }) =>
    api.post('/auth/reset-password', data),
  refresh: (refreshToken?: string) =>
    api.post('/auth/refresh', refreshToken ? { refreshToken } : {}),
  getSession: () => {
    const storedRefreshToken = localStorage.getItem('refreshToken');
    return api.get('/auth/session', {
      headers: storedRefreshToken ? { 'X-Refresh-Token': storedRefreshToken } : undefined,
    });
  },
  logout: (refreshToken?: string) =>
    api.post('/auth/logout', refreshToken ? { refreshToken } : {}),
  getMe: () => api.get('/auth/me'),
  updateProfile: (formData: FormData) => api.put('/auth/profile', formData),
  changePassword: async (data: any) => {
    const res = await api.put('/auth/change-password', data);
    const newAccessToken = res.data?.accessToken || res.data?.token;
    const newRefreshToken = res.data?.refreshToken;
    if (newAccessToken) {
      storeAuthTokens(newAccessToken, newRefreshToken);
      window.dispatchEvent(
        new CustomEvent('auth:token-refreshed', { detail: { token: newAccessToken } })
      );
    }
    return res;
  },
};

// Hostel Services
export const hostelApi = {
  getAll: (params?: any) => api.get('/hostels', { params }),
  getCities: () => api.get('/hostels/cities'),
  getAllForAdmin: (params?: any) => api.get('/hostels/admin/all', { params }),
  getById: (id: string) => api.get(`/hostels/${id}`),
  getMyHostel: () => api.get('/hostels/my/hostel'),
  create: (data: any) => api.post('/hostels', data),
  update: (id: string, data: any) => api.put(`/hostels/${id}`, data),
  delete: (id: string) => api.delete(`/hostels/${id}`),
  updateStatus: (id: string, data: { status: string; rejectionReason?: string }) =>
    api.patch(`/hostels/${id}/status`, data),
  uploadImages: (id: string, formData: FormData) => api.post(`/hostels/${id}/images`, formData),
  deleteImage: (id: string, imageIndex: number) =>
    api.delete(`/hostels/${id}/images/${imageIndex}`),
};

// Student saved hostels
export const wishlistApi = {
  getAll: () => api.get<{ success: boolean; wishlist: WishlistItem[] }>('/wishlist'),
  add: (hostelId: string) =>
    api.post<{ success: boolean; message: string }>(`/wishlist/${hostelId}`),
  remove: (hostelId: string) =>
    api.delete<{ success: boolean; message: string }>(`/wishlist/${hostelId}`),
};

// Room Services
export const roomApi = {
  getByHostel: (hostelId: string, params?: any) =>
    api.get(`/rooms/hostel/${hostelId}`, { params }),
  getById: (id: string) => api.get(`/rooms/${id}`),
  checkAvailability: (id: string, params: { checkInDate: string; checkOutDate: string }) =>
    api.get(`/rooms/${id}/check-availability`, { params }),
  create: (data: any) => api.post('/rooms', data),
  update: (id: string, data: any) => api.put(`/rooms/${id}`, data),
  delete: (id: string) => api.delete(`/rooms/${id}`),
  uploadImages: (id: string, formData: FormData) => api.post(`/rooms/${id}/images`, formData),
};

// Booking Services
export const bookingApi = {
  create: (data: any) => api.post('/bookings', data),
  getAll: (params?: any) => api.get('/bookings', { params }),
  getHostelBookings: (params?: any) => api.get('/bookings/hostel', { params }),
  getMyBookings: () => api.get('/bookings/my'),
  getById: (id: string) => api.get(`/bookings/${id}`),
  updateStatus: (id: string, data: { status: string; rejectionReason?: string }) =>
    api.patch(`/bookings/${id}/status`, data),
  cancel: (id: string, data?: { cancellationReason?: string }) =>
    api.post(`/bookings/${id}/cancel`, data),
  reschedule: (id: string, data: { checkInDate: string; checkOutDate: string; reason?: string }) =>
    api.post(`/bookings/${id}/reschedule`, data),
  decideReschedule: (id: string, rescheduleId: string, data: { decision: 'Approved' | 'Rejected'; reason?: string }) =>
    api.post(`/bookings/${id}/reschedule/${rescheduleId}/decision`, data),
  updateRefund: (id: string, data: {
    refundStatus: 'NotRequired' | 'Pending' | 'Processing' | 'Refunded' | 'Failed';
    refundAmount?: number;
    refundReason?: string;
    refundTransactionId?: string;
  }) => api.patch(`/bookings/${id}/refund`, data),
};

// Payment Services
export const paymentApi = {
  createOrder: (bookingId: string) => api.post('/payments/create-order', { bookingId }),
  verifyPayment: (data: any) => api.post('/payments/verify', data),
  getHistory: () => api.get('/payments'),
  getReceipt: (id: string) => api.get(`/payments/receipt/${id}`),
};

// Review Services
export const reviewApi = {
  getByHostel: (hostelId: string) => api.get(`/reviews/hostel/${hostelId}`),
  add: (data: { hostelId: string; rating: number; comment: string }) =>
    api.post('/reviews', data),
  delete: (id: string) => api.delete(`/reviews/${id}`),
};

// Dashboard Services
export const dashboardApi = {
  getSuperAdminStats: () => api.get('/dashboard/superadmin'),
  getHostelAdminStats: () => api.get('/dashboard/hosteladmin'),
  getStudentStats: () => api.get('/dashboard/student'),
};

// Notification Services
export const notificationApi = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
};

// User Management Services (Super Admin)
export const userApi = {
  getAll: (params?: any) => api.get('/users', { params }),
  getById: (id: string) => api.get(`/users/${id}`),
  createHostelAdmin: (data: any) => api.post('/users/hostel-admin', data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
  toggleStatus: (id: string) => api.patch(`/users/${id}/toggle-status`),
};
