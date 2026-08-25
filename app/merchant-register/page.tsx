'use client'

import { useState, useActionState, useEffect } from 'react'
import { registerMerchant } from '@/app/actions/merchant'
import dynamic from 'next/dynamic'
import Link from 'next/link'

// MapPicker di-load dynamic supaya tidak error SSR karena butuh window object
const MapPicker = dynamic(() => import('./MapPicker'), { 
  ssr: false, 
  loading: () => (
    <div className="h-[300px] w-full bg-emerald-50/50 animate-pulse rounded-xl flex flex-col items-center justify-center text-emerald-500 gap-3 border border-emerald-100">
      <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
      <span className="font-bold text-xs tracking-widest uppercase">Memuat Peta...</span>
    </div>
  )
})

export default function MerchantRegisterPage() {
  const [state, formAction, isPending] = useActionState(registerMerchant, undefined)
  const [location, setLocation] = useState<{lat: number, lng: number} | undefined>(undefined)
  const [address, setAddress] = useState('')
  const [isDetecting, setIsDetecting] = useState(false)

  // Auto detect location on mount
  useEffect(() => {
    handleDetectLocation()
  }, [])

  // Reverse Geocoding saat marker berubah (dengan debounce)
  useEffect(() => {
    if (!location) return
    
    const fetchAddress = async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${location.lat}&lon=${location.lng}&format=json`)
        const data = await res.json()
        if (data && data.display_name) {
          setAddress(data.display_name)
        }
      } catch (error) {
        console.error("Gagal mendapatkan alamat:", error)
      }
    }

    const timeoutId = setTimeout(() => {
      fetchAddress()
    }, 1000)

    return () => clearTimeout(timeoutId)
  }, [location])

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation tidak didukung di browser ini.")
      return
    }
    setIsDetecting(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        })
        setIsDetecting(false)
      },
      (error) => {
        console.warn("Error GPS:", error.message)
        setIsDetecting(false)
        // Default ke Jakarta jika gagal
        if (!location) setLocation({ lat: -6.200000, lng: 106.816666 })
      },
      { enableHighAccuracy: true, timeout: 5000 }
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-orange-200">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl flex items-center justify-center shadow-xl shadow-orange-500/30 text-white">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          </div>
        </div>
        <h2 className="text-center text-3xl font-extrabold text-gray-900 tracking-tight">
          Buka Toko di GoCepat Food
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Jangkau lebih banyak pelanggan dengan mendaftarkan UMKM Anda.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-4 shadow-2xl shadow-gray-200/50 sm:rounded-3xl sm:px-10 border border-gray-100">
          <form action={formAction} className="space-y-6">
            
            {state?.error && (
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <p className="text-sm text-red-800 font-medium">{state.error}</p>
              </div>
            )}

            <div>
              <label htmlFor="nama_toko" className="block text-sm font-semibold text-gray-700">Nama Toko</label>
              <input id="nama_toko" name="nama_toko" type="text" required
                className="mt-2 block w-full rounded-xl border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-orange-500 sm:text-sm transition-all"
                placeholder="Misal: Nasi Goreng Gila Pak Budi"
              />
            </div>

            <div>
              <label htmlFor="kategori" className="block text-sm font-semibold text-gray-700">Kategori</label>
              <select id="kategori" name="kategori" required
                className="mt-2 block w-full rounded-xl border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-orange-500 sm:text-sm transition-all bg-white"
              >
                <option value="">Pilih Kategori</option>
                <option value="Makanan Utama">Makanan Utama</option>
                <option value="Minuman">Minuman</option>
                <option value="Jajanan">Jajanan / Snack</option>
                <option value="Cepat Saji">Cepat Saji</option>
                <option value="Sehat">Makanan Sehat</option>
              </select>
            </div>

            <div>
              <label htmlFor="deskripsi" className="block text-sm font-semibold text-gray-700">Deskripsi Singkat (Opsional)</label>
              <textarea id="deskripsi" name="deskripsi" rows={2}
                className="mt-2 block w-full rounded-xl border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-orange-500 sm:text-sm transition-all"
                placeholder="Jelaskan spesialisasi toko Anda..."
              />
            </div>

            <div>
              <label htmlFor="alamat" className="block text-sm font-semibold text-gray-700">Alamat Lengkap</label>
              <textarea id="alamat" name="alamat" required rows={2}
                className="mt-2 block w-full rounded-xl border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-orange-500 sm:text-sm transition-all"
                placeholder="Memuat alamat dari peta..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            {/* Hidden inputs untuk menyimpan state lokasi ke form data */}
            <input type="hidden" name="lat" value={location?.lat || ''} />
            <input type="hidden" name="lng" value={location?.lng || ''} />

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-semibold text-gray-700">Titik Lokasi Toko (Peta)</label>
                <button type="button" onClick={handleDetectLocation} disabled={isDetecting}
                  className="text-xs text-orange-600 font-bold hover:text-orange-700 flex items-center gap-1"
                >
                  {isDetecting ? 'Mendeteksi...' : 'Deteksi GPS'}
                </button>
              </div>
              <p className="text-xs text-gray-500 mb-3">Geser (drag) marker di peta untuk menyesuaikan lokasi akurat toko Anda.</p>
              
              <MapPicker 
                defaultLocation={location}
                onLocationSelect={(lat, lng) => setLocation({lat, lng})} 
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isPending || !location}
                className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-lg shadow-orange-500/30 text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed hover:-translate-y-0.5"
              >
                {isPending ? 'Mendaftarkan Toko...' : 'Daftar Sekarang'}
              </button>
            </div>
          </form>
          
          <div className="mt-6 text-center">
             <Link href="/" className="text-sm font-medium text-gray-500 hover:text-gray-900">Kembali ke Beranda</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
