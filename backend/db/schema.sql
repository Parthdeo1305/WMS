CREATE DATABASE IF NOT EXISTS wms_db;
USE wms_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (email)
);

-- Locations master (valid warehouse locations for inventory and shipments)
-- Primary key is the business identifier `name` (e.g. LOC-001).
CREATE TABLE IF NOT EXISTS locations (
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (name)
);

-- Categories master (item categories for inventory)
-- Primary key is the business identifier `name`.
CREATE TABLE IF NOT EXISTS categories (
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (name)
);

-- Gate-In table
CREATE TABLE IF NOT EXISTS gate_in (
  gate_in_id VARCHAR(50) NOT NULL,
  vehicle_number VARCHAR(50) NOT NULL,
  driver_name VARCHAR(100) NOT NULL,
  supplier VARCHAR(150) NOT NULL,
  material_type VARCHAR(100) NOT NULL,
  gate_in_time DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (gate_in_id),
  INDEX idx_gate_in_vehicle (vehicle_number),
  INDEX idx_gate_in_supplier (supplier),
  INDEX idx_gate_in_time (gate_in_time)
);

-- Shipments table
CREATE TABLE IF NOT EXISTS shipments (
  shipment_id VARCHAR(100) NOT NULL,
  gate_in_id VARCHAR(50) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL,
  batch_number VARCHAR(100) NOT NULL,
  warehouse_location VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (shipment_id),
  CONSTRAINT fk_shipments_gate_in FOREIGN KEY (gate_in_id) REFERENCES gate_in(gate_in_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_shipments_location FOREIGN KEY (warehouse_location) REFERENCES locations(name) ON UPDATE CASCADE,
  INDEX idx_shipments_gate_in_id (gate_in_id),
  INDEX idx_shipments_product_name (product_name)
);

-- Inventory table
CREATE TABLE IF NOT EXISTS inventory (
  inventory_id VARCHAR(50) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL,
  location VARCHAR(100) NOT NULL,
  category VARCHAR(100) DEFAULT NULL,
  batch_number VARCHAR(100) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (inventory_id),
  CONSTRAINT fk_inventory_location FOREIGN KEY (location) REFERENCES locations(name) ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_category FOREIGN KEY (category) REFERENCES categories(name) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_inventory_product (product_name),
  INDEX idx_inventory_location (location),
  INDEX idx_inventory_category (category),
  INDEX idx_inventory_batch (batch_number)
);

-- Outbound table (FIFO stock deduction; stores allocations as JSON)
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

-- Outbound items (batch-level allocations)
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
  CONSTRAINT fk_outbound_items_outbound FOREIGN KEY (outbound_id) REFERENCES outbound(outbound_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_outbound_items_inventory FOREIGN KEY (inventory_id) REFERENCES inventory(inventory_id) ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Seed data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE outbound_items;
TRUNCATE TABLE outbound;
TRUNCATE TABLE shipments;
TRUNCATE TABLE inventory;
TRUNCATE TABLE gate_in;
SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO users (name, email, password, role)
VALUES
  ('Admin User', 'admin@wms.local', '$2a$10$Q31kTWdLj5XMlZb4Wq0.eOQfZ7ztFGJMdeU9N0Lza8u6pLWznd/6K', 'admin'), -- password: Admin@123
  ('Staff User', 'staff@wms.local', '$2a$10$Q31kTWdLj5XMlZb4Wq0.eOQfZ7ztFGJMdeU9N0Lza8u6pLWznd/6K', 'staff'),
  ('Ops Lead', 'opslead@wms.local', '$2a$10$Q31kTWdLj5XMlZb4Wq0.eOQfZ7ztFGJMdeU9N0Lza8u6pLWznd/6K', 'admin'),
  ('Warehouse Staff 1', 'staff1@wms.local', '$2a$10$Q31kTWdLj5XMlZb4Wq0.eOQfZ7ztFGJMdeU9N0Lza8u6pLWznd/6K', 'staff'),
  ('Warehouse Staff 2', 'staff2@wms.local', '$2a$10$Q31kTWdLj5XMlZb4Wq0.eOQfZ7ztFGJMdeU9N0Lza8u6pLWznd/6K', 'staff')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  password = VALUES(password),
  role = VALUES(role);

DROP TEMPORARY TABLE IF EXISTS seed_numbers;
CREATE TEMPORARY TABLE seed_numbers (
  n INT PRIMARY KEY
);

INSERT INTO seed_numbers (n)
SELECT seq_numbers.n
FROM (
  SELECT ones.d + (tens.d * 10) + (hundreds.d * 100) + 1 AS n
  FROM (
    SELECT 0 AS d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
    UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9
  ) AS ones
  CROSS JOIN (
    SELECT 0 AS d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
    UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9
  ) AS tens
  CROSS JOIN (
    SELECT 0 AS d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
    UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9
  ) AS hundreds
) AS seq_numbers
WHERE seq_numbers.n <= 200
ORDER BY seq_numbers.n;

-- Seed default locations (LOC-001 to LOC-050) so inventory/shipments reference valid locations
INSERT IGNORE INTO locations (name)
SELECT CONCAT('LOC-', LPAD(n, 3, '0'))
FROM seed_numbers
WHERE n <= 50;

INSERT IGNORE INTO categories (name) VALUES
  ('Electronics'),
  ('Furniture'),
  ('Packaging'),
  ('Auto Parts'),
  ('Textile'),
  ('Chemicals'),
  ('Medical Supplies'),
  ('Food Grade');

INSERT INTO gate_in (gate_in_id, vehicle_number, driver_name, supplier, material_type, gate_in_time)
SELECT
  CONCAT('GIN-', LPAD(n, 6, '0')) AS gate_in_id,
  CONCAT('TRK-', LPAD(n, 4, '0')) AS vehicle_number,
  ELT(
    ((n - 1) % 20) + 1,
    'Ramesh Kumar',
    'Suresh Yadav',
    'Amit Sharma',
    'Rahul Verma',
    'Vikram Singh',
    'Nitin Patil',
    'Rajesh Gupta',
    'Arjun Mehta',
    'Manoj Tiwari',
    'Deepak Chauhan',
    'Sanjay Joshi',
    'Anil Mishra',
    'Prakash Naik',
    'Vivek Reddy',
    'Karan Malhotra',
    'Pankaj Jain',
    'Tarun Bansal',
    'Rohit Kulkarni',
    'Harish Nair',
    'Dinesh Pawar'
  ) AS driver_name,
  ELT(
    ((n - 1) % 12) + 1,
    'Tata Electronics',
    'Reliance Retail Supplies',
    'Godrej Logistics',
    'Mahindra Industrial Parts',
    'Asian Paints Chemicals',
    'Dabur Consumer Goods',
    'ITC Packaging Solutions',
    'Havells Electricals',
    'Crompton Appliances',
    'Bharat Furniture Works',
    'Apollo Medical Traders',
    'Amul Food Distributors'
  ) AS supplier,
  CASE (n - 1) % 8
    WHEN 0 THEN 'Electronics'
    WHEN 1 THEN 'Furniture'
    WHEN 2 THEN 'Packaging'
    WHEN 3 THEN 'Auto Parts'
    WHEN 4 THEN 'Textile'
    WHEN 5 THEN 'Chemicals'
    WHEN 6 THEN 'Medical Supplies'
    ELSE 'Food Grade'
  END AS material_type,
  NOW() - INTERVAL (n * 4) HOUR AS gate_in_time
FROM seed_numbers
WHERE n <= 60;

INSERT INTO shipments (shipment_id, gate_in_id, product_name, quantity, batch_number, warehouse_location)
SELECT
  CONCAT('INB-', LPAD(2000 + n, 5, '0')) AS shipment_id,
  CONCAT('GIN-', LPAD(((n - 1) % 60) + 1, 6, '0')) AS gate_in_id,
  ELT(
    ((n - 1) % 30) + 1,
    'LED TV 42 inch',
    'LED TV 55 inch',
    'Office Chair',
    'Office Table',
    'Laptop 14 inch',
    'Desktop Monitor 24 inch',
    'Wireless Keyboard',
    'Wireless Mouse',
    'Laser Printer',
    'Barcode Scanner',
    'Pallet Rack',
    'Plastic Crate',
    'Ceiling Fan',
    'Air Cooler',
    'Water Dispenser',
    'Safety Helmet',
    'Industrial Gloves',
    'Packing Tape',
    'Corrugated Box Large',
    'CCTV Camera',
    'Dual Band Router',
    'Extension Board',
    'Power Drill',
    'Steel Almirah',
    'Executive Desk',
    'Conference Chair',
    'Whiteboard',
    'Projector',
    'UPS 1kVA',
    'Fire Extinguisher'
  ) AS product_name,
  10 + MOD(n * 7, 190) AS quantity,
  CONCAT('BATCH-SHP-', LPAD(n, 4, '0')) AS batch_number,
  CONCAT('LOC-', LPAD(((n - 1) % 50) + 1, 3, '0')) AS warehouse_location
FROM seed_numbers
WHERE n <= 180;

INSERT INTO inventory (inventory_id, product_name, quantity, location, batch_number)
SELECT
  CONCAT('INV-', LPAD(n, 8, '0')) AS inventory_id,
  ELT(
    ((n - 1) % 40) + 1,
    'LED TV 42 inch',
    'LED TV 55 inch',
    'LED TV 65 inch',
    'Office Chair',
    'Office Table',
    'Laptop 14 inch',
    'Laptop 15 inch',
    'Desktop Monitor 24 inch',
    'Desktop Monitor 27 inch',
    'Wireless Keyboard',
    'Wireless Mouse',
    'Mechanical Keyboard',
    'Laser Printer',
    'Inkjet Printer',
    'Barcode Scanner',
    'Thermal Label Printer',
    'Pallet Rack',
    'Plastic Crate',
    'Ceiling Fan',
    'Air Cooler',
    'Water Dispenser',
    'Safety Helmet',
    'Industrial Gloves',
    'Packing Tape',
    'Stretch Film Roll',
    'Corrugated Box Large',
    'Corrugated Box Medium',
    'CCTV Camera',
    'DVR Recorder',
    'Dual Band Router',
    'Network Switch 24 Port',
    'Extension Board',
    'Power Drill',
    'Steel Almirah',
    'Executive Desk',
    'Conference Chair',
    'Whiteboard',
    'Projector',
    'UPS 1kVA',
    'Fire Extinguisher'
  ) AS product_name,
  CASE
    WHEN MOD(n, 17) = 0 THEN 0
    WHEN MOD(n, 7) = 0 THEN 5 + MOD(n, 4)
    ELSE 20 + MOD(n * 11, 180)
  END AS quantity,
  CONCAT('LOC-', LPAD(((n - 1) % 50) + 1, 3, '0')) AS location,
  CONCAT('BATCH-INV-', LPAD(n, 4, '0')) AS batch_number
FROM seed_numbers
WHERE n <= 200;

DROP TEMPORARY TABLE IF EXISTS seed_numbers;
