# HostelHub – Hostel Booking & Living Management System

A modern, responsive **hostel booking management system** built with **React, Vite, TypeScript, Tailwind CSS and Ant Design** on the frontend, and **Node.js, Express, MongoDB (Mongoose), JWT, Socket.IO and Razorpay** on the backend.

---

## 🚀 Key Features

### 1. Three-Tier Role-Based Access Control (RBAC)

- 👑 **Super Admin**
  - Platform KPIs: hostels, admins, students, bookings and revenue.
  - Approve or reject hostel registrations with feedback. Rejected hostels keep a read-only dashboard.
  - Manage hostels, user accounts and hostel-admin credentials (activate / deactivate).
  - Inspect all bookings and payments, and manage refunds.

- 🏢 **Hostel Admin**
  - Manage hostel profile, images, amenities and house rules.
  - Add, edit and delete rooms (Single, Double, Triple, Dormitory) with bed capacity, monthly rent, daily rate and calendar-month pricing.
  - Live bed occupancy and occupancy-rate analytics.
  - Approve or reject booking requests (rejection reason required).
  - Run the stay lifecycle: **Check-In → Start Stay → Check-Out → Complete**. Each action unlocks only on the correct date.
  - Approve or reject guest **reschedule requests**, and update **refund status**.
  - View a full **status history** (who changed what, and when) for every booking.

- 🎓 **Student / Resident**
  - Search verified hostels by city, gender category, budget and amenities.
  - Real-time bed availability that prevents double-booking and date collisions.
  - Automatic price calculation from the chosen dates.
  - Pay only after the hostel approves, within the payment window. Secure checkout with Razorpay (and a test payment simulator).
  - Printable receipts with transaction IDs.
  - Ratings and reviews, allowed only after checkout.
  - Cancel with a tiered cancellation fee, and request new dates (reschedule).

### 2. Real-Time & Automation

- **Socket.IO** pushes live booking and notification updates (authenticated at `/socket.io`).
- **Automatic expiry:** an unpaid `Approved` booking becomes `Expired` once its payment deadline passes. The student is notified and the beds are released.
- **Automatic no-show:** a `Confirmed`, paid booking becomes `NoShow` if the guest has not checked in after the grace period.
- A background sweep runs every **60 seconds** and recalculates room occupancy whenever a booking expires or becomes a no-show.

### 3. Security

- Short-lived **access tokens** with **refresh-token rotation** and session handling through HTTP-only cookies.
- Role-based route guards and write-permission checks for hostel admins.
- Razorpay HMAC signature verification.
- Cloudinary image upload with automatic cleanup of replaced images.

---

## 🔄 Booking Status Lifecycle

```
Pending ──► Approved ──► Confirmed ──► CheckedIn ──► InProgress ──► CheckedOut ──► Completed
   │            │             │
   ▼            ▼             ▼
Rejected     Expired        NoShow
                  (any pre-stay state) ──► Cancelled
```

| Status | Meaning |
| :--- | :--- |
| `Pending` | Student submitted a request. Beds are held. |
| `Approved` | Hostel approved. The student must pay before `paymentDeadline`. |
| `Rejected` | Hostel declined (reason recorded). |
| `Expired` | Payment window passed without payment (set automatically). |
| `Confirmed` | Payment verified. |
| `NoShow` | Paid guest did not check in within the grace period (set automatically). |
| `CheckedIn` | Admin checked the guest in on or after the check-in date. |
| `InProgress` | Stay has started. |
| `CheckedOut` | Guest left, on or after the check-out date. |
| `Completed` | Booking closed. Reviews are now allowed. |
| `Cancelled` | Cancelled by the guest or the hostel. |

Every transition is stored in `statusHistory` with the previous status, new status, actor (`guest`, `admin` or `system`), reason and timestamp.

### Cancellation fees

| When the guest cancels | Fee |
| :--- | :--- |
| 7 or more days before check-in | 10% of total |
| 1 to 7 days before check-in | 25% |
| Less than 24 hours before check-in | 50% |
| After check-in time | 100% |

The charge is stored as `cancellationCharge`. Refund progress is tracked with `refundStatus` (`NotRequired`, `Pending`, `Processing`, `Refunded`, `Failed`) and `refundAmount`.

### Rescheduling

A guest requests new dates. The booking keeps its old dates until the hostel approves, and each request is stored in `rescheduleHistory` (`Pending`, `Approved` or `Rejected`).

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Ant Design 5, Lucide Icons, Axios, Day.js, Socket.IO client |
| **Backend** | Node.js (ES Modules), Express 5, Socket.IO, Mongoose, JWT, bcryptjs, Multer, Cloudinary SDK, Razorpay SDK |
| **Database** | MongoDB Atlas, with an automatic in-memory MongoDB fallback for local testing |

---

## ⚙️ Environment Variables

Create `backend/.env`:

| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `MONGO_URI` | Yes (prod) | in-memory DB | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | – | Signs access tokens |
| `JWT_REFRESH_SECRET` | Yes | – | Signs refresh tokens |
| `JWT_ACCESS_EXPIRE` | No | `15m` | Access-token lifetime |
| `JWT_REFRESH_EXPIRE` | No | `7d` | Refresh-token lifetime |
| `CLIENT_URL` | Yes (prod) | – | Frontend origin, for CORS and cookies |
| `PORT` | No | `5001` | API port |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | For live payments | test simulator | Razorpay credentials |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | For image upload | – | Image storage |
| `PAYMENT_DEADLINE_MINUTES` | No | `15` | Time a student has to pay after approval |
| `CHECK_IN_GRACE_MINUTES` | No | `120` | Minutes after check-in time before a paid booking becomes `NoShow` |

Create `frontend/.env` for production:

| Variable | Purpose |
| :--- | :--- |
| `VITE_API_URL` | Backend API URL, ending in `/api` |
| `VITE_REALTIME_URL` | Backend origin for Socket.IO |

> **Never commit `.env` files or real keys.**

---

## 🗄️ Database Setup

1. Set `MONGO_URI` in `backend/.env`:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/hostel_booking?retryWrites=true&w=majority
   ```
2. On first boot the server connects and seeds demo data.
3. If `MONGO_URI` is missing or a placeholder, the server falls back to an embedded in-memory MongoDB, so you can test with zero setup. Data resets on each restart.

---

## 🔑 Demo Accounts (local development only)

Seeded for testing, with one-click login buttons on the login screen.

| Role | Email | Password |
| :--- | :--- | :--- |
| Super Admin | `superadmin@hostelhub.com` | `Admin@12345` |
| Hostel Admin 1 | `admin.skyline@hostelhub.com` | `Hostel@12345` |
| Hostel Admin 2 | `admin.greenwood@hostelhub.com` | `Hostel@12345` |
| Student | `student@hostelhub.com` | `Student@12345` |

> ⚠️ **Do not seed or expose these accounts in production.** Change the passwords or remove the seed data before going public.

---

## 🏃 Quick Start

```bash
# Backend
cd backend
npm install
npm run dev          # http://localhost:5001  ·  health: /api/health

# Frontend (new terminal)
cd frontend
npm install
npm run dev          # http://localhost:5173

# Optional: re-run the seed script
cd backend && npm run seed
```

From the repo root you can also use `npm run dev:backend`, `npm run dev:frontend`, `npm run build:frontend` and `npm run seed`.

### Production notes

- Set `VITE_API_URL`, `VITE_REALTIME_URL` and the backend `CLIENT_URL` as described above.
- **Serverless hosts (e.g. Vercel) cannot keep WebSockets or the 60-second background sweep running.** Without a realtime URL the UI falls back to periodic refresh. For reliable auto-expiry and no-show handling, host the backend on a persistent server (Render, Railway, a VPS), or trigger the lifecycle sweep with a scheduled cron job.

---

## 🧪 Tests

```bash
cd backend
node test-booking-lifecycle.js      # status transitions
node --test utils/                  # amenity validation, calendar pricing, tokens, Cloudinary cleanup
```

---

## 📡 REST API Reference

All routes are prefixed with `/api`.

### 🔐 Auth (`/auth`)
- `POST /auth/register` – create a student or hostel-admin account
- `POST /auth/login` – log in, issue access token and refresh cookie
- `POST /auth/refresh` – rotate the refresh token and issue a new access token
- `GET  /auth/session` – check the current session
- `POST /auth/logout` – end the session
- `GET  /auth/me` – profile and hostel context
- `PUT  /auth/profile` – update profile and avatar
- `PUT  /auth/change-password` – change password

### 🏢 Hostels (`/hostels`)
- `GET    /hostels` – search and filter
- `GET    /hostels/cities` – list available cities
- `GET    /hostels/:id` – hostel details with rooms
- `GET    /hostels/my/hostel` – the logged-in admin's hostel
- `GET    /hostels/admin/all` – all hostels (Super Admin)
- `POST   /hostels` · `PUT /hostels/:id` – create or update (image upload supported)
- `PATCH  /hostels/:id/status` – approve or reject (Super Admin)
- `DELETE /hostels/:id` – remove (Super Admin)

### 🛏️ Rooms (`/rooms`)
- `GET    /rooms/hostel/:hostelId` – rooms of a hostel
- `GET    /rooms/:id` – room details
- `GET    /rooms/:id/check-availability` – live bed availability
- `POST   /rooms` · `PUT /rooms/:id` · `DELETE /rooms/:id` – manage rooms (Hostel Admin)

### 📅 Bookings (`/bookings`)
- `POST   /bookings` – create a request (Student)
- `GET    /bookings/my` – my bookings (Student)
- `GET    /bookings/hostel` – my hostel's bookings (Hostel Admin)
- `GET    /bookings` – all bookings (Super Admin)
- `GET    /bookings/:id` – booking details
- `PATCH  /bookings/:id/status` – move through the lifecycle
- `POST   /bookings/:id/cancel` – cancel and compute the fee
- `POST   /bookings/:id/reschedule` – request new dates
- `POST   /bookings/:id/reschedule/:rescheduleId/decision` – approve or reject a reschedule
- `PATCH  /bookings/:id/refund` – update refund status and amount (Hostel Admin / Super Admin)

### 💳 Payments (`/payments`)
- `POST /payments/create-order` – create a Razorpay order (rejected after the payment deadline)
- `POST /payments/verify` – verify the signature and issue a receipt
- `GET  /payments` – payment history
- `GET  /payments/receipt/:id` – printable receipt

### ⭐ Reviews (`/reviews`)
- `GET    /reviews/hostel/:hostelId` – reviews for a hostel
- `POST   /reviews` – submit a review (only after checkout)
- `DELETE /reviews/:id` – remove a review

### 🔔 Notifications (`/notifications`)
- `GET   /notifications` – list
- `PATCH /notifications/read-all` – mark all as read
- `PATCH /notifications/:id/read` – mark one as read

### 👥 Users (`/users`, Super Admin)
- `GET /users` · `GET /users/:id` · `PUT /users/:id` · `DELETE /users/:id`
- `POST  /users/hostel-admin` – create a hostel admin
- `PATCH /users/:id/toggle-status` – activate or deactivate

### 📊 Dashboard (`/dashboard`)
- `GET /dashboard/superadmin` – platform KPIs, revenue, pending approvals
- `GET /dashboard/hosteladmin` – occupancy, bookings, revenue
- `GET /dashboard/student` – active stays, total spent, next check-in
