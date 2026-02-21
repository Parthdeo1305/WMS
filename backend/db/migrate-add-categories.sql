-- Run this once to add categories support (categories table + category column on inventory).
USE wms_db;

CREATE TABLE IF NOT EXISTS categories (
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (name)
);

-- Add category column to inventory (run once; omit if you already have it)
ALTER TABLE inventory ADD COLUMN category VARCHAR(100) DEFAULT NULL AFTER location;
ALTER TABLE inventory ADD INDEX idx_inventory_category (category);

INSERT IGNORE INTO categories (name) VALUES
  ('Electronics'),
  ('Furniture'),
  ('Packaging'),
  ('Auto Parts'),
  ('Textile'),
  ('Chemicals'),
  ('Medical Supplies'),
  ('Food Grade');
