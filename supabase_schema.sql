-- ============================================
--   Turf Management System — Supabase Schema
-- ============================================
-- Run this entire script in the Supabase SQL Editor

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 1. Customers ──────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL UNIQUE,
  email      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── 2. Bookings ───────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  start_time   TIME NOT NULL,
  end_time     TIME NOT NULL,
  num_players  INT  NOT NULL DEFAULT 1 CHECK (num_players >= 1),
  turf_price   NUMERIC(10,2) NOT NULL DEFAULT 0,
  player_fee   NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT end_after_start CHECK (end_time > start_time)
);

-- Index to speed up overlap queries
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- ── 3. Sports Items ───────────────────────────
CREATE TABLE IF NOT EXISTS sports_items (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name     TEXT NOT NULL,
  price    NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity >= 0)
);

-- ── 4. Booking Items ──────────────────────────
CREATE TABLE IF NOT EXISTS booking_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  item_id    UUID NOT NULL REFERENCES sports_items(id) ON DELETE RESTRICT,
  quantity   INT  NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- ── 5. Payments ───────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  amount     NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  method     TEXT NOT NULL DEFAULT 'cash' CHECK (method IN ('cash','upi','card','bank_transfer')),
  paid_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── 6. Maintenance ────────────────────────────
CREATE TABLE IF NOT EXISTS maintenance (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description TEXT NOT NULL,
  cost        NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  logged_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Row Level Security (disable for dev, enable for prod) ──────────
-- ALTER TABLE customers   ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE bookings    ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE sports_items ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE booking_items ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE payments    ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE maintenance ENABLE ROW LEVEL SECURITY;

-- ── Sample seed data (optional) ───────────────
-- INSERT INTO sports_items (name, price, quantity) VALUES
--   ('Football', 50, 3),
--   ('Cricket Bat', 30, 5),
--   ('Volleyball', 40, 2),
--   ('Badminton Set', 60, 4);
