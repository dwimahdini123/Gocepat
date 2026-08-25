-- Hapus policy yang lama
DROP POLICY IF EXISTS "Anyone can read products from approved and open stores" ON products;
DROP POLICY IF EXISTS "Merchants can read own products" ON products;
DROP POLICY IF EXISTS "Merchants can insert own products" ON products;
DROP POLICY IF EXISTS "Merchants can update own products" ON products;

-- Buat policy baru dengan sintaks yang lebih aman (tanpa prefix products.)
CREATE POLICY "Anyone can read products from approved and open stores" ON products 
FOR SELECT USING (
  is_deleted = false AND
  EXISTS (
    SELECT 1 FROM stores 
    WHERE stores.id = store_id 
    AND stores.is_approved = true 
    AND stores.is_open = true
  )
);

CREATE POLICY "Merchants can read own products" ON products 
FOR SELECT USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = store_id AND stores.merchant_id = auth.uid())
);

CREATE POLICY "Merchants can insert own products" ON products 
FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = store_id AND stores.merchant_id = auth.uid())
);

CREATE POLICY "Merchants can update own products" ON products 
FOR UPDATE USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = store_id AND stores.merchant_id = auth.uid())
);
