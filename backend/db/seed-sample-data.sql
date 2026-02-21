CREATE DATABASE IF NOT EXISTS wms_db;
USE wms_db;

/*
  Non-destructive sample seed:
  - Does NOT drop databases or truncate tables.
  - Inserts sample rows only when the target table is empty.
  - Uses deterministic IDs so reruns are safe.
*/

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

-- Gate-In sample data (only if empty)
INSERT IGNORE INTO gate_in (gate_in_id, vehicle_number, driver_name, supplier, material_type, gate_in_time)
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
WHERE n <= 60
  AND (SELECT COUNT(*) FROM gate_in) = 0;

-- Shipments sample data (only if empty)
INSERT IGNORE INTO shipments (shipment_id, gate_in_id, product_name, quantity, batch_number, warehouse_location)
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
WHERE n <= 180
  AND (SELECT COUNT(*) FROM shipments) = 0
  AND EXISTS (SELECT 1 FROM gate_in WHERE gate_in_id = 'GIN-000001')
  AND EXISTS (SELECT 1 FROM locations WHERE name = 'LOC-001');

-- Inventory sample data (only if empty)
INSERT IGNORE INTO inventory (inventory_id, product_name, quantity, location, batch_number)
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
WHERE n <= 200
  AND (SELECT COUNT(*) FROM inventory) = 0
  AND EXISTS (SELECT 1 FROM locations WHERE name = 'LOC-001');

DROP TEMPORARY TABLE IF EXISTS seed_numbers;
