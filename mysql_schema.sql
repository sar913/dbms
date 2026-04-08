-- ============================================
-- Turf Management System — MySQL Schema
-- ============================================

-- ── 1. Customers ──────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── 2. Bookings ───────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  customer_id CHAR(36) NOT NULL,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  num_players INT NOT NULL DEFAULT 1,
  turf_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  player_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  status ENUM('confirmed','cancelled') DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_customer
    FOREIGN KEY (customer_id)
    REFERENCES customers(id)
    ON DELETE CASCADE,

  CONSTRAINT chk_players CHECK (num_players >= 1),
  CONSTRAINT chk_time CHECK (end_time > start_time)
) ENGINE=InnoDB;

-- Indexes
CREATE INDEX idx_bookings_date ON bookings(booking_date);
CREATE INDEX idx_bookings_status ON bookings(status);

-- ── 3. Sports Items ───────────────────────────
CREATE TABLE IF NOT EXISTS sports_items (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,

  CONSTRAINT chk_price CHECK (price >= 0),
  CONSTRAINT chk_quantity CHECK (quantity >= 0)
) ENGINE=InnoDB;

-- ── 4. Booking Items ──────────────────────────
CREATE TABLE IF NOT EXISTS booking_items (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  booking_id CHAR(36) NOT NULL,
  item_id CHAR(36) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,

  FOREIGN KEY (booking_id)
    REFERENCES bookings(id)
    ON DELETE CASCADE,

  FOREIGN KEY (item_id)
    REFERENCES sports_items(id)
    ON DELETE RESTRICT,

  CONSTRAINT chk_bi_qty CHECK (quantity >= 1)
) ENGINE=InnoDB;

-- ── 5. Payments ───────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  booking_id CHAR(36) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method ENUM('cash','upi','card','bank_transfer') DEFAULT 'cash',
  paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (booking_id)
    REFERENCES bookings(id)
    ON DELETE RESTRICT,

  CONSTRAINT chk_amount CHECK (amount > 0)
) ENGINE=InnoDB;

-- ── 6. Maintenance ────────────────────────────
CREATE TABLE IF NOT EXISTS maintenance (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  description TEXT NOT NULL,
  cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT chk_cost CHECK (cost >= 0)
) ENGINE=InnoDB;
