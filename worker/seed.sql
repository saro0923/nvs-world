-- Starter categories for the pet shop. Safe to run again: existing ones are kept.
-- Rename, reorder or delete them later in /admin → Categories.
INSERT OR IGNORE INTO categories (id, name, slug, sort_order) VALUES
  ('cat-food',        'Food',             'food',        1),
  ('cat-treats',      'Treats',           'treats',      2),
  ('cat-toys',        'Toys',             'toys',        3),
  ('cat-accessories', 'Accessories',      'accessories', 4),
  ('cat-grooming',    'Grooming',         'grooming',    5),
  ('cat-health',      'Health care',      'health-care', 6),
  ('cat-beds',        'Beds & cages',     'beds-cages',  7),
  ('cat-aquarium',    'Aquarium',         'aquarium',    8);
