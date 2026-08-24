'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function login(prevState: any, formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signup(prevState: any, formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    options: {
      data: {
        name: formData.get('name') as string,
        role: formData.get('role') as string || 'customer',
        phone: formData.get('phone') as string,
      }
    }
  }

  const { data: authData, error } = await supabase.auth.signUp(data)

  if (error) {
    return { error: error.message }
  }

  // Masukkan data tambahan ke tabel users menggunakan auth id
  if (authData.user) {
    const { error: insertError } = await supabase.from('users').insert({
      id: authData.user.id,
      email: data.email,
      name: data.options.data.name,
      role: data.options.data.role,
      phone: data.options.data.phone
    })
    
    if (insertError) {
       console.error("Gagal menyimpan data ke tabel users:", insertError)
       return { error: "Gagal menyimpan data profil" }
    }
    
    // Jika role driver, tambahkan juga ke tabel drivers
    if (data.options.data.role === 'driver') {
        const { error: driverError } = await supabase.from('drivers').insert({
            user_id: authData.user.id,
            vehicle_type: formData.get('vehicle_type') as string || 'Motor',
            plate_number: formData.get('plate_number') as string || '-'
        })
        if (driverError) {
            console.error("Gagal menyimpan data ke tabel drivers:", driverError)
        }
    }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
