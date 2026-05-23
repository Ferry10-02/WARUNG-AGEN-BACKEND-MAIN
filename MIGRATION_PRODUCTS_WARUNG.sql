-- ============================================================
-- MIGRATION: Add warung_id support to products table
-- ============================================================
-- Purpose: Enable warung to create and manage their own products
-- Date: May 4, 2026

USE warung_agen;

-- Add warung_id column to products table
ALTER TABLE products 
ADD COLUMN warung_id INT NULL AFTER agen_id;

-- Add foreign key constraint for warung_id
ALTER TABLE products 
ADD CONSTRAINT fk_products_warung 
FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;

-- Create index for warung_id queries
CREATE INDEX idx_warung ON products(warung_id);

-- Ensure at least one of agen_id or warung_id is present (optional constraint via trigger)
-- Products belong to either agen or warung, but not both
DELIMITER //

DROP TRIGGER IF EXISTS check_product_owner //

CREATE TRIGGER check_product_owner 
BEFORE INSERT ON products 
FOR EACH ROW
BEGIN
  IF (NEW.agen_id IS NULL AND NEW.warung_id IS NULL) THEN
    SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Product must belong to either agen or warung';
  END IF;
  
  IF (NEW.agen_id IS NOT NULL AND NEW.warung_id IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Product cannot belong to both agen and warung';
  END IF;
END //

DELIMITER ;

-- Verify schema
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'products' AND TABLE_SCHEMA = 'warung_agen'
ORDER BY ORDINAL_POSITION;
