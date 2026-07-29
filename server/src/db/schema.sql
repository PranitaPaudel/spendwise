-- ============================================
-- SpendWise Database Schema
-- ============================================

-- Users table
CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  currency    VARCHAR(10) DEFAULT 'NPR',
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Categories table
CREATE TABLE categories (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  type        VARCHAR(10) CHECK (type IN ('income', 'expense')) NOT NULL,
  color       VARCHAR(20) DEFAULT '#4CAF50',
  icon        VARCHAR(50) DEFAULT 'other',
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Transactions table
CREATE TABLE transactions (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER REFERENCES users(id) ON DELETE CASCADE,
  category_id     INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  title           VARCHAR(200) NOT NULL,
  amount          NUMERIC(12,2) NOT NULL,
  type            VARCHAR(10) CHECK (type IN ('income', 'expense')) NOT NULL,
  currency        VARCHAR(10) DEFAULT 'NPR',
  amount_in_npr   NUMERIC(12,2),
  date            DATE NOT NULL,
  note            TEXT,
  is_recurring    BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Budgets table
CREATE TABLE budgets (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
  category_id   INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  amount        NUMERIC(12,2) NOT NULL,
  month         INTEGER CHECK (month BETWEEN 1 AND 12),
  year          INTEGER NOT NULL,
  created_at    TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, category_id, month, year)
);

-- Goals table
CREATE TABLE goals (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title           VARCHAR(200) NOT NULL,
  target_amount   NUMERIC(12,2) NOT NULL,
  saved_amount    NUMERIC(12,2) DEFAULT 0,
  target_date     DATE NOT NULL,
  status          VARCHAR(20) DEFAULT 'active',
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Anomaly logs table
CREATE TABLE anomaly_logs (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER REFERENCES users(id) ON DELETE CASCADE,
  transaction_id  INTEGER REFERENCES transactions(id) ON DELETE CASCADE,
  category_id     INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  z_score         NUMERIC(8,4),
  message         TEXT,
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Currency rates table
CREATE TABLE currency_rates (
  id          SERIAL PRIMARY KEY,
  from_curr   VARCHAR(10) NOT NULL,
  to_curr     VARCHAR(10) DEFAULT 'NPR',
  rate        NUMERIC(12,6) NOT NULL,
  updated_at  TIMESTAMP DEFAULT NOW(),
  UNIQUE(from_curr, to_curr)
);

-- Recurring transactions template table
CREATE TABLE recurring_transactions (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
  category_id   INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  title         VARCHAR(200) NOT NULL,
  amount        NUMERIC(12,2) NOT NULL,
  type          VARCHAR(10) CHECK (type IN ('income', 'expense')) NOT NULL,
  frequency     VARCHAR(20) DEFAULT 'monthly',
  next_date     DATE NOT NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- Family Finance Tables
-- ============================================

-- Family group
CREATE TABLE IF NOT EXISTS families (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  created_by  INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Family members
CREATE TABLE IF NOT EXISTS family_members (
  id          SERIAL PRIMARY KEY,
  family_id   INTEGER REFERENCES families(id) ON DELETE CASCADE,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  role        VARCHAR(20) DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  status      VARCHAR(20) DEFAULT 'active' CHECK (status IN ('pending', 'active')),
  joined_at   TIMESTAMP DEFAULT NOW(),
  UNIQUE(family_id, user_id)
);

-- Email invitations
CREATE TABLE IF NOT EXISTS family_invitations (
  id          SERIAL PRIMARY KEY,
  family_id   INTEGER REFERENCES families(id) ON DELETE CASCADE,
  invited_by  INTEGER REFERENCES users(id) ON DELETE CASCADE,
  email       VARCHAR(150) NOT NULL,
  token       VARCHAR(255) UNIQUE NOT NULL,
  status      VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
  expires_at  TIMESTAMP NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Shared family budgets
CREATE TABLE IF NOT EXISTS family_budgets (
  id          SERIAL PRIMARY KEY,
  family_id   INTEGER REFERENCES families(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  amount      NUMERIC(12,2) NOT NULL,
  month       INTEGER CHECK (month BETWEEN 1 AND 12),
  year        INTEGER NOT NULL,
  color       VARCHAR(20) DEFAULT '#4CAF50',
  created_at  TIMESTAMP DEFAULT NOW(),
  UNIQUE(family_id, name, month, year)
);

-- Shared family transactions
CREATE TABLE IF NOT EXISTS family_transactions (
  id            SERIAL PRIMARY KEY,
  family_id     INTEGER REFERENCES families(id) ON DELETE CASCADE,
  budget_id     INTEGER REFERENCES family_budgets(id) ON DELETE SET NULL,
  added_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title         VARCHAR(200) NOT NULL,
  amount        NUMERIC(12,2) NOT NULL,
  type          VARCHAR(10) CHECK (type IN ('income','expense')) NOT NULL,
  date          DATE NOT NULL,
  note          TEXT,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- Allowances (pocket money)
CREATE TABLE IF NOT EXISTS family_allowances (
  id          SERIAL PRIMARY KEY,
  family_id   INTEGER REFERENCES families(id) ON DELETE CASCADE,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  amount      NUMERIC(12,2) NOT NULL,
  month       INTEGER CHECK (month BETWEEN 1 AND 12),
  year        INTEGER NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW(),
  UNIQUE(family_id, user_id, month, year)
);

-- ============================================
-- Default categories (inserted for every new user via trigger)
-- ============================================
CREATE OR REPLACE FUNCTION create_default_categories()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO categories (user_id, name, type, color, icon) VALUES
    (NEW.id, 'Food & Dining',     'expense', '#FF6B6B', 'food'),
    (NEW.id, 'Transport',         'expense', '#4ECDC4', 'transport'),
    (NEW.id, 'Shopping',          'expense', '#45B7D1', 'shopping'),
    (NEW.id, 'Entertainment',     'expense', '#96CEB4', 'entertainment'),
    (NEW.id, 'Health',            'expense', '#FFEAA7', 'health'),
    (NEW.id, 'Education',         'expense', '#DDA0DD', 'education'),
    (NEW.id, 'Utilities',         'expense', '#98D8C8', 'utilities'),
    (NEW.id, 'Other Expense',     'expense', '#B0BEC5', 'other'),
    (NEW.id, 'Salary',            'income',  '#66BB6A', 'salary'),
    (NEW.id, 'Freelance',         'income',  '#42A5F5', 'freelance'),
    (NEW.id, 'Other Income',      'income',  '#26C6DA', 'other');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER after_user_insert
AFTER INSERT ON users
FOR EACH ROW EXECUTE FUNCTION create_default_categories();