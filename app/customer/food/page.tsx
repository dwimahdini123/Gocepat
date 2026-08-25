import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'

export default async function FoodPage() {
  const supabase = await createClient()

  const { data: stores } = await supabase
    .from('stores')
    .select('id, nama_toko, deskripsi, kategori, foto_url, is_open, rating, rating_count')
    .eq('is_approved', true)
    .order('is_open', { ascending: false }) // Toko buka di atas

  return (
    <div className="flex h-screen flex-col bg-gray-50 pb-16 font-sans">
      <header className="bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md px-6 py-5 rounded-b-3xl mb-4">
        <div className="flex items-center gap-3">
          <Link href="/customer/dashboard" className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight leading-tight">GoFood</h1>
            <p className="text-orange-100 text-sm font-medium">Mau makan apa hari ini?</p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-6 py-2">
        <h2 className="font-bold text-gray-900 text-lg mb-4">Restoran Pilihan</h2>
        
        {(!stores || stores.length === 0) ? (
          <div className="text-center py-12">
            <span className="text-4xl mb-3 block">🍽️</span>
            <p className="text-gray-500 font-medium">Belum ada restoran yang tersedia saat ini.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {stores.map(store => (
              <Link 
                href={`/customer/food/${store.id}`} 
                key={store.id}
                className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all hover:shadow-md hover:border-orange-200 ${!store.is_open ? 'opacity-60 grayscale' : 'hover:-translate-y-1'}`}
              >
                <div className="h-32 bg-gray-200 w-full relative">
                  {store.foto_url ? (
                    <img src={store.foto_url} alt={store.nama_toko} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center">
                      <span className="text-4xl">🏪</span>
                    </div>
                  )}
                  {!store.is_open && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <span className="bg-white text-gray-800 px-3 py-1 rounded-full text-xs font-bold shadow-sm">TUTUP</span>
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-bold text-orange-600 shadow-sm flex items-center gap-1">
                    <span>{store.kategori}</span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-gray-900 text-lg truncate pr-2">{store.nama_toko}</h3>
                    <div className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded text-xs font-bold text-gray-700 shrink-0">
                      <span className="text-orange-500">★</span> 
                      {store.rating ? Number(store.rating).toFixed(1) : '0.0'}
                    </div>
                  </div>
                  <p className="text-gray-500 text-sm line-clamp-2">{store.deskripsi || 'Tidak ada deskripsi'}</p>

                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <BottomNav role="customer" />
    </div>
  )
}
