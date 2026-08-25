-- TAHAP D: MIGRATION SCRIPT UNTUK STORE RATING & HISTORY

-- 1. Tambah kolom rating & review untuk pesanan (terpisah dari rating driver)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS store_rating INT CHECK (store_rating >= 1 AND store_rating <= 5),
ADD COLUMN IF NOT EXISTS store_review TEXT;

-- 2. Tambah agregasi rating pada tabel stores
ALTER TABLE public.stores
ADD COLUMN IF NOT EXISTS rating DECIMAL(3,2) DEFAULT 5.00,
ADD COLUMN IF NOT EXISTS rating_count INT DEFAULT 0;

-- 3. RLS untuk Merchant: Izinkan merchant membaca orders yang terkait dengan tokonya
-- Hapus policy lama jika ada, lalu buat ulang
DROP POLICY IF EXISTS "Merchant can view own store orders" ON public.orders;
CREATE POLICY "Merchant can view own store orders" 
ON public.orders FOR SELECT 
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.stores 
        WHERE stores.id = orders.store_id 
        AND stores.merchant_id = auth.uid()
    )
);

-- (Customer update policy untuk order: karena default policy GoCepat mengizinkan update 'status' saja,
-- kita tambahkan izin update store_rating. Kita buat policy update jika belum cukup)
-- Jika customer sudah bisa update seluruh row miliknya, ini akan aman.

-- 4. Fungsi RPC untuk rate_store
CREATE OR REPLACE FUNCTION public.rate_store(p_order_id UUID, p_rating INT, p_review TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_store_id UUID;
    v_old_rating INT;
    v_current_rating DECIMAL;
    v_current_count INT;
BEGIN
    -- Pastikan order milik customer yang login
    SELECT store_id, store_rating INTO v_store_id, v_old_rating
    FROM public.orders
    WHERE id = p_order_id AND customer_id = auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found or not owned by user';
    END IF;

    IF v_store_id IS NULL THEN
        RAISE EXCEPTION 'This order does not belong to any store';
    END IF;

    -- Cegah double rating jika sudah dirating
    IF v_old_rating IS NOT NULL THEN
        RAISE EXCEPTION 'Store already rated for this order';
    END IF;

    -- Update order
    UPDATE public.orders
    SET store_rating = p_rating, store_review = p_review
    WHERE id = p_order_id;

    -- Update rata-rata rating toko secara atomik
    SELECT rating, rating_count INTO v_current_rating, v_current_count
    FROM public.stores
    WHERE id = v_store_id
    FOR UPDATE;

    -- Hitung rata-rata baru (New Avg = (Old Avg * Old Count + New Rating) / (Old Count + 1))
    -- Note: Jika default adalah 5.0 dengan count 0, rating pertama akan menggantikan default tersebut secara utuh
    IF v_current_count = 0 THEN
        UPDATE public.stores
        SET rating = p_rating::DECIMAL,
            rating_count = 1
        WHERE id = v_store_id;
    ELSE
        UPDATE public.stores
        SET rating = ROUND(((v_current_rating * v_current_count) + p_rating) / (v_current_count + 1)::NUMERIC, 2),
            rating_count = v_current_count + 1
        WHERE id = v_store_id;
    END IF;

END;
$$;
