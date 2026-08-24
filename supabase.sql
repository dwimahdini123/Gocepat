-- 1. Enum untuk Role dan Status
CREATE TYPE user_role AS ENUM ('admin', 'driver', 'customer');
CREATE TYPE order_status AS ENUM ('pending', 'accepted', 'heading_to_pickup', 'in_progress', 'completed', 'cancelled');

-- 2. Tabel Users (Menggunakan Supabase Auth id)
CREATE TABLE users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role user_role DEFAULT 'customer',
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Drivers (Ekstensi dari Users untuk driver)
CREATE TABLE drivers (
  user_id UUID REFERENCES users(id) PRIMARY KEY,
  vehicle_type TEXT,
  plate_number TEXT,
  is_online BOOLEAN DEFAULT false,
  current_lat DOUBLE PRECISION,
  current_lng DOUBLE PRECISION,
  rating DECIMAL(3,2) DEFAULT 5.00
);

-- 4. Tabel Orders
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES users(id) NOT NULL,
  driver_id UUID REFERENCES drivers(user_id),
  pickup_lat DOUBLE PRECISION NOT NULL,
  pickup_lng DOUBLE PRECISION NOT NULL,
  destination_lat DOUBLE PRECISION NOT NULL,
  destination_lng DOUBLE PRECISION NOT NULL,
  status order_status DEFAULT 'pending',
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Mengaktifkan RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Policies untuk Users
CREATE POLICY "Users can read own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can read all users" ON users FOR SELECT USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can update all users" ON users FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Policies untuk Drivers
CREATE POLICY "Anyone can read driver profiles" ON drivers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Drivers can update own profile" ON drivers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all drivers" ON drivers FOR ALL USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Policies untuk Orders
CREATE POLICY "Customers can read own orders" ON orders FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "Customers can create orders" ON orders FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Customers can update/cancel own orders" ON orders FOR UPDATE USING (auth.uid() = customer_id);

CREATE POLICY "Drivers can read pending and own orders" ON orders FOR SELECT USING (
  status = 'pending' OR auth.uid() = driver_id
);
CREATE POLICY "Drivers can update assigned orders" ON orders FOR UPDATE USING (auth.uid() = driver_id);

CREATE POLICY "Admins can read all orders" ON orders FOR SELECT USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can update all orders" ON orders FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);
