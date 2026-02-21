-- Adds production-style outbound order tables/columns (FIFO allocations stored row-wise).
-- Safe to run multiple times: uses INFORMATION_SCHEMA guards.

USE wms_db;

-- Ensure base outbound table exists (older DBs may not have it)
CREATE TABLE IF NOT EXISTS outbound (
  outbound_id VARCHAR(50) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  requested_quantity INT NOT NULL,
  fulfilled_quantity INT NOT NULL,
  reference VARCHAR(150) DEFAULT NULL,
  destination VARCHAR(150) DEFAULT NULL,
  allocations_json LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (outbound_id),
  INDEX idx_outbound_product_name (product_name),
  INDEX idx_outbound_created_at (created_at)
);

-- Add order-level columns to outbound (header)
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD COLUMN order_number VARCHAR(100) NULL AFTER outbound_id',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND COLUMN_NAME = 'order_number'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD COLUMN customer_name VARCHAR(150) NULL AFTER order_number',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND COLUMN_NAME = 'customer_name'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD COLUMN dispatch_date DATE NULL AFTER customer_name',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND COLUMN_NAME = 'dispatch_date'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD COLUMN status VARCHAR(30) NOT NULL DEFAULT ''created'' AFTER dispatch_date',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND COLUMN_NAME = 'status'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Add helpful indexes if missing
SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD UNIQUE INDEX uq_outbound_order_number (order_number)',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND INDEX_NAME = 'uq_outbound_order_number'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD INDEX idx_outbound_customer_name (customer_name)',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND INDEX_NAME = 'idx_outbound_customer_name'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE outbound ADD INDEX idx_outbound_dispatch_date (dispatch_date)',
    'SELECT 1'
  )
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'outbound'
    AND INDEX_NAME = 'idx_outbound_dispatch_date'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Backfill order_number for existing rows (keeps unique index happy; NULLs are allowed too)
UPDATE outbound
SET order_number = outbound_id
WHERE order_number IS NULL OR order_number = '';

-- Allocation history table (one row per batch deduction)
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
  INDEX idx_outbound_items_inventory_id (inventory_id),
  CONSTRAINT fk_outbound_items_outbound FOREIGN KEY (outbound_id)
    REFERENCES outbound(outbound_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_outbound_items_inventory FOREIGN KEY (inventory_id)
    REFERENCES inventory(inventory_id) ON DELETE RESTRICT ON UPDATE CASCADE
);
