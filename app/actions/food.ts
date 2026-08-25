'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createFoodOrder(
  storeId: string, 
  pickupLat: number, 
  pickupLng: number, 
  destLat: number, 
  destLng: number, 
  deliveryFee: number, 
  items: { product_id: string, quantity: number }[]
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'User tidak ditemukan' }

  try {
    // Panggil RPC create_food_order
    const { data: orderId, error } = await supabase.rpc('create_food_order', {
      p_customer_id: user.id,
      p_store_id: storeId,
      p_pickup_lat: pickupLat,
      p_pickup_lng: pickupLng,
      p_dest_lat: destLat,
      p_dest_lng: destLng,
      p_delivery_fee: deliveryFee,
      p_items: items
    })

    if (error) {
      console.error('RPC Error:', error)
      return { success: false, error: error.message || 'Gagal membuat pesanan' }
    }

    revalidatePath('/customer/dashboard')
    return { success: true, orderId }
  } catch (err: any) {
    console.error('Checkout error:', err)
    return { success: false, error: err.message || 'Terjadi kesalahan sistem' }
  }
}
