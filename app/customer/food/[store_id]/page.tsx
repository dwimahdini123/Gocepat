import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import StoreClient from './StoreClient'

export default async function StoreDetailPage({ params }: { params: Promise<{ store_id: string }> }) {
  const { store_id } = await params
  const supabase = await createClient()

  // 1. Ambil data toko
  const { data: store } = await supabase
    .from('stores')
    .select('*')
    .eq('id', store_id)
    .eq('is_approved', true)
    .single()

  if (!store) {
    notFound()
  }

  // 2. Ambil produk toko yang aktif
  const { data: products } = await supabase
    .from('products')
    .select('id, nama_produk, deskripsi, harga, foto_url, stok')
    .eq('store_id', store_id)
    .eq('is_deleted', false)
    .eq('is_available', true)

  return <StoreClient store={store} products={products || []} />
}
