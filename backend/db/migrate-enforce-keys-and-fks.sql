-- Run this once on an existing DB to:
-- 1) Remove numeric `id` columns from tables
-- 2) Promote business identifiers to PRIMARY KEYs (e.g. shipments.shipment_id)
-- 3) Add logical foreign keys where possible
--
-- Notes:
-- - This is a breaking change for older code that relied on numeric IDs.
-- - If you have existing rows with invalid location/category values, adding FKs will fail.
-- - If shipments.shipment_id contains duplicates, promoting it to PRIMARY KEY will fail.
-- - If you have custom foreign keys/indexes, you may need to adjust the script.

USE wms_db;

SET FOREIGN_KEY_CHECKS = 0;

-- Legacy schemas use `id INT AUTO_INCREMENT PRIMARY KEY`.
-- When we drop PRIMARY KEY to promote business identifiers, MySQL requires that an AUTO_INCREMENT
-- column remain indexed; otherwise it errors with ER_WRONG_AUTO_KEY.
-- Remove AUTO_INCREMENT first so we can safely re-key and then drop the legacy `id` columns.
ALTER TABLE users MODIFY id INT NOT NULL;
ALTER TABLE locations MODIFY id INT NOT NULL;
ALTER TABLE categories MODIFY id INT NOT NULL;
ALTER TABLE gate_in MODIFY id INT NOT NULL;
ALTER TABLE shipments MODIFY id INT NOT NULL;
ALTER TABLE inventory MODIFY id INT NOT NULL;

-- Drop known FKs (if present) so we can re-key tables safely
SET @sql = (
  SELECT CONCAT('ALTER TABLE shipments DROP FOREIGN KEY ', tc.CONSTRAINT_NAME)
  FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
  WHERE tc.TABLE_SCHEMA = DATABASE()
    AND tc.TABLE_NAME = 'shipments'
    AND tc.CONSTRAINT_TYPE = 'FOREIGN KEY'
    AND tc.CONSTRAINT_NAME = 'fk_shipments_gate_in'
  LIMIT 1
);
SET @sql = IFNULL(@sql, 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT CONCAT('ALTER TABLE shipments DROP FOREIGN KEY ', tc.CONSTRAINT_NAME)
  FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
  WHERE tc.TABLE_SCHEMA = DATABASE()
    AND tc.TABLE_NAME = 'shipments'
    AND tc.CONSTRAINT_TYPE = 'FOREIGN KEY'
    AND tc.CONSTRAINT_NAME = 'fk_shipments_location'
  LIMIT 1
);
SET @sql = IFNULL(@sql, 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT CONCAT('ALTER TABLE inventory DROP FOREIGN KEY ', tc.CONSTRAINT_NAME)
  FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
  WHERE tc.TABLE_SCHEMA = DATABASE()
    AND tc.TABLE_NAME = 'inventory'
    AND tc.CONSTRAINT_TYPE = 'FOREIGN KEY'
    AND tc.CONSTRAINT_NAME = 'fk_inventory_location'
  LIMIT 1
);
SET @sql = IFNULL(@sql, 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT CONCAT('ALTER TABLE inventory DROP FOREIGN KEY ', tc.CONSTRAINT_NAME)
  FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
  WHERE tc.TABLE_SCHEMA = DATABASE()
    AND tc.TABLE_NAME = 'inventory'
    AND tc.CONSTRAINT_TYPE = 'FOREIGN KEY'
    AND tc.CONSTRAINT_NAME = 'fk_inventory_category'
  LIMIT 1
);
SET @sql = IFNULL(@sql, 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- USERS: email becomes PK; remove users.id
ALTER TABLE users DROP PRIMARY KEY;
ALTER TABLE users ADD PRIMARY KEY (email);
ALTER TABLE users DROP COLUMN id;

-- LOCATIONS: name becomes PK; remove locations.id
ALTER TABLE locations DROP PRIMARY KEY;
ALTER TABLE locations ADD PRIMARY KEY (name);
ALTER TABLE locations DROP COLUMN id;

-- CATEGORIES: name becomes PK; remove categories.id
ALTER TABLE categories DROP PRIMARY KEY;
ALTER TABLE categories ADD PRIMARY KEY (name);
ALTER TABLE categories DROP COLUMN id;

-- GATE_IN: add gate_in_id, backfill from old numeric id, then remove gate_in.id
ALTER TABLE gate_in ADD COLUMN gate_in_id VARCHAR(50) NULL FIRST;
UPDATE gate_in
SET gate_in_id = CONCAT('GIN-', LPAD(id, 6, '0'))
WHERE gate_in_id IS NULL;
ALTER TABLE gate_in DROP PRIMARY KEY;
ALTER TABLE gate_in MODIFY gate_in_id VARCHAR(50) NOT NULL;
ALTER TABLE gate_in ADD PRIMARY KEY (gate_in_id);
ALTER TABLE gate_in DROP COLUMN id;

-- SHIPMENTS: shipment_id becomes PK; convert gate_in_id INT -> VARCHAR and map to new gate_in_id format; remove shipments.id
ALTER TABLE shipments MODIFY gate_in_id VARCHAR(50) NOT NULL;
UPDATE shipments
SET gate_in_id = CONCAT('GIN-', LPAD(gate_in_id, 6, '0'))
WHERE gate_in_id REGEXP '^[0-9]+$';
ALTER TABLE shipments DROP PRIMARY KEY;
ALTER TABLE shipments ADD PRIMARY KEY (shipment_id);
ALTER TABLE shipments DROP COLUMN id;

-- INVENTORY: add inventory_id, backfill from old numeric id, then remove inventory.id
ALTER TABLE inventory ADD COLUMN inventory_id VARCHAR(50) NULL FIRST;
UPDATE inventory
SET inventory_id = CONCAT('INV-', LPAD(id, 8, '0'))
WHERE inventory_id IS NULL;
ALTER TABLE inventory DROP PRIMARY KEY;
ALTER TABLE inventory MODIFY inventory_id VARCHAR(50) NOT NULL;
ALTER TABLE inventory ADD PRIMARY KEY (inventory_id);
ALTER TABLE inventory DROP COLUMN id;

-- OUTBOUND: ensure table exists with outbound_id PK (older DBs may not have it)
CREATE TABLE IF NOT EXISTS outbound (
  outbound_id VARCHAR(50) NOT NULL,
  order_number VARCHAR(100) DEFAULT NULL,
  customer_name VARCHAR(150) DEFAULT NULL,
  dispatch_date DATE DEFAULT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'created',
  product_name VARCHAR(150) NOT NULL,
  requested_quantity INT NOT NULL,
  fulfilled_quantity INT NOT NULL,
  reference VARCHAR(150) DEFAULT NULL,
  destination VARCHAR(150) DEFAULT NULL,
  allocations_json LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (outbound_id),
  UNIQUE KEY uq_outbound_order_number (order_number),
  INDEX idx_outbound_customer_name (customer_name),
  INDEX idx_outbound_dispatch_date (dispatch_date),
  INDEX idx_outbound_product_name (product_name),
  INDEX idx_outbound_created_at (created_at)
);

-- OUTBOUND ITEMS: batch-level allocation history
CREATE TABLE IF NOT EXISTS outbound_items (
  outbound_item_id VARCHAR(50) NOT NULL,
  outbound_id VARCHAR(50) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  inventory_id VARCHAR(50) NOT NULL,
  batch_number VARCHAR(100) NOT NULL,
  location VARCHAR(100) NOT NULL,
  deducted_quantity INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (outbound_item_id),
  INDEX idx_outbound_items_outbound_id (outbound_id),
  INDEX idx_outbound_items_inventory_id (inventory_id)
);

SET FOREIGN_KEY_CHECKS = 1;

-- Re-add FKs using the new PKs
ALTER TABLE shipments
  ADD CONSTRAINT fk_shipments_gate_in FOREIGN KEY (gate_in_id) REFERENCES gate_in(gate_in_id) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_shipments_location FOREIGN KEY (warehouse_location) REFERENCES locations(name) ON UPDATE CASCADE;

ALTER TABLE inventory
  ADD CONSTRAINT fk_inventory_location FOREIGN KEY (location) REFERENCES locations(name) ON UPDATE CASCADE,
  ADD CONSTRAINT fk_inventory_category FOREIGN KEY (category) REFERENCES categories(name) ON DELETE SET NULL ON UPDATE CASCADE;

-- Add OUTBOUND ITEMS FKs (requires inventory and outbound PKs)
ALTER TABLE outbound_items
  ADD CONSTRAINT fk_outbound_items_outbound FOREIGN KEY (outbound_id)
    REFERENCES outbound(outbound_id) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_outbound_items_inventory FOREIGN KEY (inventory_id)
    REFERENCES inventory(inventory_id) ON DELETE RESTRICT ON UPDATE CASCADE;
