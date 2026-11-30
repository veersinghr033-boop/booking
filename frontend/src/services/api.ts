import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.PROD
      ? 'https://booking-murex-three.vercel.app/api'
      : '/api'),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach token if stored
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

// Response Interceptor: Centralized error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-redirect on login or health check
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/me')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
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
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (formData: FormData) =>
    api.put('/auth/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  changePassword: (data: any) => api.put('/auth/change-password', data),
};

// Hostel Services
export const hostelApi = {
  getAll: (params?: any) => api.get('/hostels', { params }),
  getAllForAdmin: (params?: any) => api.get('/hostels/admin/all', { params }),
  getById: (id: string) => api.get(`/hostels/${id}`),
  getMyHostel: () => api.get('/hostels/my/hostel'),
  create: (data: any) => api.post('/hostels', data),
  update: (id: string, data: any) => api.put(`/hostels/${id}`, data),
  delete: (id: string) => api.delete(`/hostels/${id}`),
  updateStatus: (id: string, data: { status: string; rejectionReason?: string }) =>
    api.patch(`/hostels/${id}/status`, data),
  uploadImages: (id: string, formData: FormData) =>
    api.post(`/hostels/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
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
  uploadImages: (id: string, formData: FormData) =>
    api.post(`/rooms/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Booking Services
export const bookingApi = {
  create: (data: any) => api.post('/bookings', data),
  getAll: (params?: any) => api.get('/bookings', { params }),
  getHostelBookings: (params?: any) => api.get('/bookings/hostel', { params }),
  getMyBookings: () => api.get('/bookings/my'),
  getById: (id: string) => api.get(`/bookings/${id}`),
  updateStatus: (id: string, data: { status: string; rejectionReason?: string; checkInActual?: string; checkOutActual?: string }) =>
    api.patch(`/bookings/${id}/status`, data),
  cancel: (id: string, data?: { cancellationReason?: string }) =>
    api.post(`/bookings/${id}/cancel`, data),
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
