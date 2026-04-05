# 🏟️ Turf Management System

A full-stack Turf Booking & Management System built with **React (Vite)**, **Node.js + Express**, and **Supabase (PostgreSQL)**.

---

## 📁 Project Structure

```
dbms/
├── backend/
│   ├── server.js
│   ├── .env
│   ├── config/supabase.js
│   ├── controllers/
│   │   ├── customerController.js
│   │   ├── bookingController.js
│   │   ├── itemController.js
│   │   ├── bookingItemController.js
│   │   ├── paymentController.js
│   │   └── maintenanceController.js
│   └── routes/
│       ├── customers.js
│       ├── bookings.js
│       ├── items.js
│       ├── bookingItems.js
│       ├── payments.js
│       └── maintenance.js
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── services/api.js
│       └── pages/
│           ├── Dashboard.jsx
│           ├── Customers.jsx
│           ├── Bookings.jsx
│           ├── Payments.jsx
│           ├── SportsItems.jsx
│           └── Maintenance.jsx
└── supabase_schema.sql
```

---

## ⚙️ Setup Instructions

### Step 1 — Supabase Database

1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. In your project, open **SQL Editor**.
3. Paste and run the contents of `supabase_schema.sql`.
4. From **Project Settings → API**, copy your:
   - **Project URL** → `SUPABASE_URL`
   - **anon public key** → `SUPABASE_KEY`

---

### Step 2 — Backend

```bash
cd backend
```

Edit `.env`:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
PORT=5000
```

Start the server:
```bash
npm run dev
```

Backend runs at: `http://localhost:5000`

---

### Step 3 — Frontend

```bash
cd frontend
```

Edit `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the dev server:
```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🔌 API Reference

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers` | List all customers |
| POST | `/api/customers` | Create customer `{ name, phone, email? }` |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings` | List all bookings (with customer + items) |
| POST | `/api/bookings` | Create booking (validates slot availability) |
| GET | `/api/bookings/check-slot?booking_date=&start_time=&end_time=` | Check availability |
| PATCH | `/api/bookings/:id/cancel` | Cancel a booking |

### Sports Items
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/items` | List all items |
| POST | `/api/items` | Add item `{ name, price, quantity? }` |
| DELETE | `/api/items/:id` | Delete item |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/payments` | List all payments |
| POST | `/api/payments` | Record payment `{ booking_id, amount, method? }` |

### Maintenance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/maintenance` | List all logs |
| POST | `/api/maintenance` | Add log `{ description, cost? }` |

---

## 💡 Business Logic

- **Double-booking prevention**: Before creating a booking, the API queries overlapping slots (`start_time < new_end AND end_time > new_start`) and returns `409 Conflict` if any exist.
- **Price formula**: `total = turf_price + (num_players × player_fee) + Σ(item.unit_price × item.quantity)`
- **Payment link**: Every payment must reference a valid confirmed booking.

---

## 🎨 Features

- ✅ Dashboard with KPI cards (revenue, bookings, maintenance cost)
- ✅ Live slot availability checker on booking form
- ✅ Real-time price calculator with items breakdown
- ✅ Cancel bookings
- ✅ Payment recording with method selection (Cash / UPI / Card / Bank Transfer)
- ✅ Sports equipment inventory management
- ✅ Maintenance expense logging
- ✅ Responsive sidebar navigation
- ✅ Loading states and error alerts
