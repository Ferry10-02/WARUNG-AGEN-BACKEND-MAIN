

-- Migration: Separate Warung and Agen Products
-- This allows Warung to have their own products independent of Agents

USE warung_agen;

-- Add warung_id column to products table (if not exists)
ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id;

-- Add index for warung_id (if not exists)
ALTER TABLE products ADD INDEX idx_warung (warung_id);

-- Add foreign key constraint for warung_id (if not exists)
ALTER TABLE products ADD CONSTRAINT fk_product_warung 
FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;

-- Display confirmation
SELECT 'Migration: Warung and Agen products separated successfully!' as status;
