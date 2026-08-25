-- Eksekusi statement ALTER TYPE secara terpisah (jangan dalam satu transaksi batch jika melalui script runner tertentu, 
-- namun di Supabase SQL editor biasanya bisa dijalankan block-by-block)
COMMIT;

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'merchant';

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_type') THEN
    CREATE TYPE order_type AS ENUM ('ride', 'food');
  END IF;
END $$;

-- 1. Update tabel orders
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS order_type order_type DEFAULT 'ride',
ADD COLUMN IF NOT EXISTS store_id UUID; -- nullable

-- 2. Buat tabel stores
CREATE TABLE IF NOT EXISTS stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  merchant_id UUID REFERENCES users(id) NOT NULL UNIQUE,
  nama_toko TEXT NOT NULL,
  deskripsi TEXT,
  kategori TEXT,
  alamat TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  foto_url TEXT,
  is_open BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Buat tabel products
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  nama_produk TEXT NOT NULL,
  deskripsi TEXT,
  harga DECIMAL(10,2) NOT NULL,
  foto_url TEXT,
  stok INTEGER DEFAULT 0,
  is_available BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Buat tabel order_items
CREATE TABLE IF NOT EXISTS order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price_at_order DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tambahkan foreign key untuk store_id di tabel orders (merujuk ke tabel stores)
ALTER TABLE orders 
ADD CONSTRAINT fk_orders_store 
FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE SET NULL;

-- 5. Aktifkan RLS
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- 5b. Berikan hak akses ke role authenticated dan anon (wajib untuk Supabase)
GRANT ALL ON TABLE stores TO authenticated, anon, service_role;
GRANT ALL ON TABLE products TO authenticated, anon, service_role;
GRANT ALL ON TABLE order_items TO authenticated, anon, service_role;

-- 6. RLS Policies untuk Stores
CREATE POLICY "Anyone can read approved and open stores" ON stores 
FOR SELECT USING (is_approved = true AND is_open = true);

CREATE POLICY "Merchants can read own store" ON stores 
FOR SELECT USING (auth.uid() = merchant_id);

CREATE POLICY "Merchants can insert own store" ON stores 
FOR INSERT WITH CHECK (auth.uid() = merchant_id);

CREATE POLICY "Merchants can update own store" ON stores 
FOR UPDATE USING (auth.uid() = merchant_id);

CREATE POLICY "Admins can manage all stores" ON stores 
FOR ALL USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- 7. RLS Policies untuk Products
CREATE POLICY "Anyone can read products from approved and open stores" ON products 
FOR SELECT USING (
  is_deleted = false AND
  EXISTS (
    SELECT 1 FROM stores 
    WHERE stores.id = products.store_id 
    AND stores.is_approved = true 
    AND stores.is_open = true
  )
);

CREATE POLICY "Merchants can read own products" ON products 
FOR SELECT USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.merchant_id = auth.uid())
);

CREATE POLICY "Merchants can insert own products" ON products 
FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.merchant_id = auth.uid())
);

CREATE POLICY "Merchants can update own products" ON products 
FOR UPDATE USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.merchant_id = auth.uid())
);

CREATE POLICY "Admins can manage all products" ON products 
FOR ALL USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- 8. RLS Policies untuk Order Items
CREATE POLICY "Customers can read own order items" ON order_items 
FOR SELECT USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.customer_id = auth.uid())
);

CREATE POLICY "Customers can insert order items" ON order_items 
FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.customer_id = auth.uid())
);

CREATE POLICY "Drivers can read assigned order items" ON order_items 
FOR SELECT USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.driver_id = auth.uid())
);

CREATE POLICY "Merchants can read order items for their store" ON order_items 
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM orders 
    JOIN stores ON orders.store_id = stores.id 
    WHERE orders.id = order_items.order_id AND stores.merchant_id = auth.uid()
  )
);

CREATE POLICY "Admins can read all order items" ON order_items 
FOR SELECT USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);
