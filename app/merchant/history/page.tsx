'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function MerchantHistoryPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [store, setStore] = useState<any>(null)
  
  // Stats
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [totalCompleted, setTotalCompleted] = useState(0)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      // 1. Dapatkan store milik merchant ini
      const { data: storeData } = await supabase
        .from('stores')
        .select('*')
        .eq('merchant_id', user.id)
        .single()

      if (!storeData) {
        setLoading(false)
        return
      }
      setStore(storeData)

      // 2. Ambil orders berstatus completed atau cancelled
      const { data: ordersData } = await supabase
        .from('orders')
        .select(`
          id,
          created_at,
          status,
          price,
          delivery_fee,
          store_rating,
          store_review,
          users (name),
          order_items (
            quantity,
            price_at_order,
            products (nama_produk)
          )
        `)
        .eq('store_id', storeData.id)
        .in('status', ['completed', 'cancelled'])
        .order('created_at', { ascending: false })

      if (ordersData) {
        setOrders(ordersData)
        
        // Hitung statistik
        let rev = 0
        let comp = 0
        ordersData.forEach(o => {
          if (o.status === 'completed') {
            comp++
            // Pendapatan bersih = total harga - ongkos kirim (ongkos kirim milik driver)
            // Atau bisa dihitung langsung dari order_items price_at_order * quantity
            const orderRevenue = Number(o.price) - Number(o.delivery_fee || 0)
            rev += orderRevenue
          }
        })
        setTotalRevenue(rev)
        setTotalCompleted(comp)
      }
      setLoading(false)
    }

    fetchData()
  }, [supabase, router])

  if (loading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Memuat data...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-24">
      <header className="bg-white shadow-sm sticky top-0 z-10 px-4 py-4 border-b border-gray-100 flex justify-between items-center">
        <h1 className="text-xl font-bold text-gray-900">Riwayat Penjualan</h1>
      </header>

      <main className="p-4 max-w-4xl mx-auto space-y-6">
        {/* Ringkasan */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 font-semibold mb-1">TOTAL PENDAPATAN</p>
            <p className="text-lg font-bold text-emerald-600">Rp {totalRevenue.toLocaleString('id-ID')}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 font-semibold mb-1">PESANAN SELESAI</p>
            <p className="text-lg font-bold text-gray-900">{totalCompleted}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 font-semibold mb-1">RATING TOKO</p>
            <p className="text-lg font-bold text-orange-500">★ {store?.rating ? Number(store.rating).toFixed(1) : '0.0'} <span className="text-xs text-gray-400">({store?.rating_count || 0})</span></p>
          </div>
        </div>

        {/* Daftar Pesanan */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">Riwayat Transaksi</h2>
          </div>
          
          <div className="divide-y divide-gray-100">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-gray-500">Belum ada riwayat pesanan.</div>
            ) : (
              orders.map(order => {
                const isCompleted = order.status === 'completed'
                const netRevenue = Number(order.price) - Number(order.delivery_fee || 0)
                
                return (
                  <div key={order.id} className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold text-gray-900">{order.users?.name || 'Customer'}</p>
                        <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${isCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                          {isCompleted ? 'SELESAI' : 'DIBATALKAN'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="my-3 bg-gray-50 p-3 rounded-xl border border-gray-100 text-sm">
                      <ul className="space-y-1">
                        {order.order_items?.map((item: any, idx: number) => (
                          <li key={idx} className="flex justify-between text-gray-700">
                            <span>{item.quantity}x {item.products?.nama_produk}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="border-t border-gray-200 mt-2 pt-2 flex justify-between font-bold text-gray-900">
                        <span>Pendapatan Kotor (Tanpa Ongkir)</span>
                        <span>Rp {netRevenue.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    {/* Rating dari Customer jika ada */}
                    {order.store_rating && (
                      <div className="mt-3 bg-orange-50 p-3 rounded-xl border border-orange-100">
                        <div className="flex items-center gap-1 mb-1">
                          <span className="text-orange-500">{'★'.repeat(order.store_rating)}{'☆'.repeat(5 - order.store_rating)}</span>
                        </div>
                        {order.store_review && (
                          <p className="text-sm text-gray-700 italic">"{order.store_review}"</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
