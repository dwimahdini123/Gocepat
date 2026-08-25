-- migration_tahap_b.sql

-- 1. Tambahkan kolom delivery_fee ke tabel orders
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS delivery_fee DECIMAL(10,2) DEFAULT 0;

-- 2. Buat fungsi RPC untuk membuat pesanan makanan (transaksi aman)
DROP FUNCTION IF EXISTS create_food_order(uuid, uuid, double precision, double precision, double precision, double precision, numeric, jsonb);

CREATE OR REPLACE FUNCTION create_food_order(
    p_customer_id UUID,
    p_store_id UUID,
    p_pickup_lat DOUBLE PRECISION,
    p_pickup_lng DOUBLE PRECISION,
    p_dest_lat DOUBLE PRECISION,
    p_dest_lng DOUBLE PRECISION,
    p_delivery_fee DECIMAL(10,2),
    p_items JSONB -- [{ "product_id": "uuid", "quantity": int }]
) RETURNS UUID AS $$
DECLARE
    v_order_id UUID;
    v_item JSONB;
    v_product_id UUID;
    v_quantity INT;
    v_product_price DECIMAL(10,2);
    v_product_stock INT;
    v_total_food_price DECIMAL(10,2) := 0;
BEGIN
    -- Validate items & Check Stock
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'product_id')::UUID;
        v_quantity := (v_item->>'quantity')::INT;

        -- Get product info and lock row
        SELECT harga, stok INTO v_product_price, v_product_stock
        FROM products
        WHERE id = v_product_id AND store_id = p_store_id AND is_deleted = false AND is_available = true
        FOR UPDATE; 

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Produk dengan ID % tidak ditemukan atau sedang tidak tersedia.', v_product_id;
        END IF;

        IF v_product_stock < v_quantity THEN
            RAISE EXCEPTION 'Stok tidak cukup untuk produk dengan ID %.', v_product_id;
        END IF;

        -- Accumulate total food price
        v_total_food_price := v_total_food_price + (v_product_price * v_quantity);
    END LOOP;

    -- Insert into orders
    INSERT INTO orders (
        customer_id, 
        store_id,
        pickup_lat, 
        pickup_lng, 
        destination_lat, 
        destination_lng, 
        price,
        delivery_fee,
        status, 
        order_type,
        vehicle_type
    ) VALUES (
        p_customer_id, 
        p_store_id,
        p_pickup_lat, 
        p_pickup_lng, 
        p_dest_lat, 
        p_dest_lng, 
        v_total_food_price + p_delivery_fee, -- Total Keseluruhan (Makanan + Ongkir)
        p_delivery_fee,
        'pending', 
        'food',
        'motorcycle' -- Default vehicle type untuk pengiriman makanan
    ) RETURNING id INTO v_order_id;

    -- Insert order items and deduct stock
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'product_id')::UUID;
        v_quantity := (v_item->>'quantity')::INT;

        SELECT harga INTO v_product_price
        FROM products WHERE id = v_product_id;

        INSERT INTO order_items (order_id, product_id, quantity, price_at_order)
        VALUES (v_order_id, v_product_id, v_quantity, v_product_price);

        -- Deduct stock
        UPDATE products
        SET stok = stok - v_quantity
        WHERE id = v_product_id;
    END LOOP;

    RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
