'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import BottomNav from '@/components/BottomNav'

interface OrderHistory {
  id: string;
  created_at: string;
  price: number;
  status: string;
  destination_lat: number;
  destination_lng: number;
}

export default function CustomerHistory() {
  const supabase = createClient()
  const [historyOrders, setHistoryOrders] = useState<OrderHistory[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHistory = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: history } = await supabase
          .from('orders')
          .select('id, created_at, price, status, destination_lat, destination_lng')
          .eq('customer_id', user.id)
          .in('status', ['completed', 'cancelled'])
          .order('created_at', { ascending: false })
          
        if (history) setHistoryOrders(history)
      }
      setLoading(false)
    }
    fetchHistory()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white shadow-sm px-6 py-4 sticky top-0 z-20">
        <h1 className="text-xl font-bold text-gray-900">Riwayat Perjalanan</h1>
      </header>

      <main className="p-4 max-w-lg mx-auto">
        {loading ? (
          <div className="flex justify-center py-10">
            <span className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></span>
          </div>
        ) : historyOrders.length === 0 ? (
          <div className="text-center py-20">
            <div className="inline-block bg-gray-100 p-4 rounded-full mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <p className="text-gray-500 font-medium">Belum ada riwayat pesanan.</p>
            <p className="text-sm text-gray-400 mt-1">Yuk pesanan GoCepat pertamamu!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {historyOrders.map(order => (
              <div key={order.id} className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-1 h-full ${order.status === 'completed' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                
                <div className="flex justify-between items-start mb-3 pl-2">
                  <div>
                    <span className="text-xs text-gray-500 font-medium tracking-wide uppercase">
                      {new Date(order.created_at).toLocaleDateString('id-ID', {day: 'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${order.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {order.status === 'completed' ? 'Selesai' : 'Dibatalkan'}
                  </span>
                </div>
                
                <div className="pl-2 mt-2">
                  <p className="text-lg font-bold text-gray-900">Rp {order.price.toLocaleString('id-ID')}</p>
                  <p className="text-sm text-gray-500 mt-1">Order ID: {order.id.split('-')[0]}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav role="customer" />
    </div>
  )
}
