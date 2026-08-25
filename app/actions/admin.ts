'use server'

import { createClient } from '@supabase/supabase-js'

export async function toggleDriverApproval(driverId: string, currentStatus: boolean) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    return { success: false, error: 'SUPABASE_SERVICE_ROLE_KEY belum ditambahkan ke file .env.local' }
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey
  )

  const { error } = await supabaseAdmin
    .from('drivers')
    .update({ is_approved: !currentStatus })
    .eq('user_id', driverId)

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true }
}

import { createClient as createServerClient } from '@/lib/supabase/server'

export async function fetchAdminData() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Belum login' }
  
  const { data: userData } = await supabase.from('users').select('role').eq('id', user.id).single()
  if (userData?.role !== 'admin') return { success: false, error: 'Akses ditolak' }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return { success: false, error: 'SUPABASE_SERVICE_ROLE_KEY belum di-set' }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey
  )

  const [usersRes, driversRes, ordersRes, storesRes] = await Promise.all([
    supabaseAdmin.from('users').select('*').eq('role', 'customer'),
    supabaseAdmin.from('drivers').select('*, users(*)'),
    supabaseAdmin.from('orders').select('*, customer:users!orders_customer_id_fkey(name)').order('created_at', { ascending: false }),
    supabaseAdmin.from('stores').select('*, users!stores_merchant_id_fkey(name, email, phone)')
  ])

  return {
    success: true,
    users: usersRes.data || [],
    drivers: driversRes.data || [],
    orders: ordersRes.data || [],
    stores: storesRes.data || []
  }
}

export async function toggleStoreApproval(storeId: string, currentStatus: boolean) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    return { success: false, error: 'SUPABASE_SERVICE_ROLE_KEY belum ditambahkan ke file .env.local' }
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey
  )

  const { error } = await supabaseAdmin
    .from('stores')
    .update({ is_approved: !currentStatus })
    .eq('id', storeId)

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true }
}
