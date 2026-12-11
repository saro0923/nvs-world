-- Pet shop catalog database (Cloudflare D1). Safe to run again.
-- Product photos are stored in Cloudflare R2; this database keeps their paths.
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  price REAL NOT NULL CHECK (price >= 0),
  original_price REAL CHECK (original_price IS NULL OR original_price >= 0),
  category_id TEXT REFERENCES categories (id) ON DELETE SET NULL,
  -- dog, cat, bird, fish, small-pet (see src/data/pets.js). NULL = suits all pets.
  pet_type TEXT CHECK (pet_type IS NULL OR pet_type IN ('dog', 'cat', 'bird', 'fish', 'small-pet')),
  brand TEXT,
  pack_size TEXT,   -- e.g. "3 kg", "400 g", "Medium"
  age_group TEXT,   -- e.g. "Puppy", "Adult", "Senior", "All ages"
  description TEXT,
  -- Choices the customer picks before ordering (size, flavour, colour): [{ name, hex }]
  variants TEXT NOT NULL DEFAULT '[]',
  -- Photos in R2: [{ path, alt }]
  images TEXT NOT NULL DEFAULT '[]',
  sold_out INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS products_pet_type ON products (pet_type);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  password_tag TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
