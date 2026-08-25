'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function registerMerchant(prevState: any, formData: FormData) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'User tidak ditemukan. Silakan login kembali.' }

  const nama_toko = formData.get('nama_toko') as string
  const deskripsi = formData.get('deskripsi') as string
  const kategori = formData.get('kategori') as string
  const alamat = formData.get('alamat') as string
  const latStr = formData.get('lat') as string
  const lngStr = formData.get('lng') as string
  
  if (!nama_toko || !alamat || !latStr || !lngStr) {
    return { error: 'Semua field wajib (kecuali deskripsi) harus diisi, termasuk lokasi peta.' }
  }

  const lat = parseFloat(latStr)
  const lng = parseFloat(lngStr)

  // Insert to stores
  const { error: storeError } = await supabase.from('stores').insert({
    merchant_id: user.id,
    nama_toko,
    deskripsi,
    kategori,
    alamat,
    lat,
    lng,
    is_approved: false,
    is_open: false
  })

  if (storeError) {
    if (storeError.code === '23505') { // unique violation
      return { error: 'Anda sudah mendaftarkan toko sebelumnya.' }
    }
    console.error('Error insert store:', storeError)
    return { error: 'Gagal mendaftarkan toko.' }
  }

  // Update role to merchant
  const { error: roleError } = await supabase.from('users')
    .update({ role: 'merchant' })
    .eq('id', user.id)

  if (roleError) {
    console.error('Error update role:', roleError)
    return { error: 'Toko terdaftar namun gagal update role user.' }
  }

  revalidatePath('/', 'layout')
  redirect('/merchant/dashboard')
}

export async function toggleStoreStatus(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const storeId = formData.get('store_id') as string
  const currentStatus = formData.get('current_status') as string

  // Validasi kepemilikan toko
  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('id', storeId)
    .eq('merchant_id', user.id)
    .single()

  if (!store) return

  const newStatus = currentStatus === 'open' ? false : true

  await supabase
    .from('stores')
    .update({ is_open: newStatus })
    .eq('id', storeId)

  revalidatePath('/merchant/dashboard')
}

