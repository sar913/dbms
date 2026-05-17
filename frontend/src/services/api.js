import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Add interceptor to include turf_id in headers
API.interceptors.request.use((config) => {
  const turfId = localStorage.getItem('turf_id');
  if (turfId) {
    config.headers['x-turf-id'] = turfId;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// ── Auth ───────────────────────────────────────
export const login = (credentials) => API.post('/auth/login', credentials);

// ── Customers ──────────────────────────────────
export const getCustomers = () => API.get('/customers');
export const createCustomer = (data) => API.post('/customers', data);
export const deleteCustomer = (id) => API.delete(`/customers/${id}`);

// ── Bookings ───────────────────────────────────
export const getBookings = () => API.get('/bookings');
export const createBooking = (data) => API.post('/bookings', data);
export const checkSlot = (params) => API.get('/bookings/check-slot', { params });
export const cancelBooking = (id) => API.patch(`/bookings/${id}/cancel`);
export const deleteBooking = (id) => API.delete(`/bookings/${id}`);

// ── Sports Items ───────────────────────────────
export const getItems = () => API.get('/items');
export const createItem = (data) => API.post('/items', data);
export const deleteItem = (id) => API.delete(`/items/${id}`);

// ── Booking Items ──────────────────────────────
export const getBookingItems = (bookingId) => API.get(`/booking-items/${bookingId}`);

// ── Payments ───────────────────────────────────
export const getPayments = () => API.get('/payments');
export const createPayment = (data) => API.post('/payments', data);
export const deletePayment = (id) => API.delete(`/payments/${id}`);

// ── Maintenance ────────────────────────────────
export const getMaintenance = () => API.get('/maintenance');
export const createMaintenance = (data) => API.post('/maintenance', data);
export const deleteMaintenance = (id) => API.delete(`/maintenance/${id}`);

// ── Reports ──────────────────────────────────
export const getReportStats = (start, end) => API.get(`/reports?start=${start}&end=${end}`);

// ── Turf Settings ────────────────────────────
export const getTurfSettings = () => API.get('/turfs/settings');
export const updateTurfSettings = (data) => API.put('/turfs/settings', data);
