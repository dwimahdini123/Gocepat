'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import { logout } from '@/app/actions/auth'
import BottomNav from '@/components/BottomNav'

export default function DriverProfile() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    vehicle_type: '',
    plate_number: ''
  })
  const [rating, setRating] = useState<number | null>(null)
  const [isApproved, setIsApproved] = useState(false)

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        const { data: userData } = await supabase.from('users').select('name, phone').eq('id', user.id).single()
        const { data: driverData } = await supabase.from('drivers').select('vehicle_type, plate_number, rating, is_approved').eq('user_id', user.id).single()
        
        if (userData && driverData) {
          setFormData({ 
            name: userData.name || '', 
            phone: userData.phone || '',
            vehicle_type: driverData.vehicle_type || 'motorcycle',
            plate_number: driverData.plate_number || ''
          })
          setRating(driverData.rating)
          setIsApproved(!!driverData.is_approved)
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
    const p1 = supabase.from('users').update({ name: formData.name, phone: formData.phone }).eq('id', userId)
    const p2 = supabase.from('drivers').update({ vehicle_type: formData.vehicle_type, plate_number: formData.plate_number }).eq('user_id', userId)
    
    const [res1, res2] = await Promise.all([p1, p2])
    setSaving(false)
    
    if (res1.error || res2.error) {
      toast.error('Gagal memperbarui profil.')
    } else {
      toast.success('Profil berhasil diperbarui!')
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Memuat...</div>

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm p-6">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Profil Driver</h1>
        </div>

        <div className="flex flex-col items-center justify-center mb-8">
          <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl font-bold uppercase mb-3">
            {formData.name.charAt(0) || 'D'}
          </div>
          <div className="flex items-center gap-1 bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm font-bold">
            ★ {rating ? rating.toFixed(1) : 'Baru'}
          </div>
          {!isApproved && (
            <div className="mt-2 text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded">
              Status: Belum Disetujui
            </div>
          )}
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
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Kendaraan</label>
            <select 
              value={formData.vehicle_type}
              onChange={(e) => setFormData({...formData, vehicle_type: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="motorcycle">Motor</option>
              <option value="car">Mobil</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plat Nomor</label>
            <input 
              type="text" 
              value={formData.plate_number}
              onChange={(e) => setFormData({...formData, plate_number: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 focus:ring-emerald-500 focus:border-emerald-500 uppercase"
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

        <div className="mt-8 pt-6 border-t border-gray-100">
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
      <BottomNav role="driver" />
    </div>
  )
}
