'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import { logout } from '@/app/actions/auth'
import BottomNav from '@/components/BottomNav'

export default function CustomerProfile() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
  })

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        const { data } = await supabase.from('users').select('name, phone').eq('id', user.id).single()
        if (data) {
          setFormData({ name: data.name || '', phone: data.phone || '' })
        }
      }
      setLoading(false)
    }
    fetchProfile()
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return
    setSaving(true)
    const { error } = await supabase.from('users').update({ name: formData.name, phone: formData.phone }).eq('id', userId)
    setSaving(false)
    if (error) {
      toast.error('Gagal memperbarui profil: ' + error.message)
    } else {
      toast.success('Profil berhasil diperbarui!')
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Memuat...</div>

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm p-6">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Profil Saya</h1>
        </div>

        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl font-bold uppercase">
            {formData.name.charAt(0) || 'U'}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 focus:ring-emerald-500 focus:border-emerald-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Telepon</label>
            <input 
              type="tel" 
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 focus:ring-emerald-500 focus:border-emerald-500"
              required
            />
          </div>
          <button 
            type="submit" 
            disabled={saving}
            className="w-full bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-emerald-700 transition-colors mt-4 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col gap-3">
          <a href="/merchant-register" className="w-full text-center bg-orange-50 text-orange-600 border border-orange-200 font-bold py-3 px-4 rounded-lg hover:bg-orange-100 transition-colors">
            Buka Toko GoFood
          </a>
          <form action={logout}>
            <button 
              type="submit" 
              className="w-full bg-red-50 text-red-600 font-bold py-3 px-4 rounded-lg hover:bg-red-100 transition-colors"
            >
              Keluar Akun
            </button>
          </form>
        </div>
      </div>
      <BottomNav role="customer" />
    </div>
  )
}
