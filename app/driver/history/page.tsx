'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import BottomNav from '@/components/BottomNav'

interface Order {
  id: string;
  price: number;
  status: string;
  created_at: string;
  users?: { name: string };
}

export default function DriverHistory() {
  const supabase = createClient()
  const [historyOrders, setHistoryOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHistory = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: history } = await supabase
          .from('orders')
          .select('id, created_at, price, status, users(name)')
          .eq('driver_id', user.id)
          .in('status', ['completed'])
          .order('created_at', { ascending: false })
          
        if (history) setHistoryOrders(history as any)
      }
      setLoading(false)
    }
    fetchHistory()
  }, [])

  const totalEarnings = historyOrders.reduce((sum, order) => sum + Number(order.price), 0)

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white shadow-sm px-6 py-4 sticky top-0 z-20">
        <h1 className="text-xl font-bold text-gray-900">Riwayat Pekerjaan</h1>
      </header>

      <main className="p-4 max-w-lg mx-auto">
        {loading ? (
          <div className="flex justify-center py-10">
            <span className="animate-spin h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full"></span>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-emerald-600 rounded-2xl p-6 text-center text-white shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white opacity-10 rounded-full"></div>
              <p className="text-emerald-100 mb-1 text-sm font-medium">Total Pendapatan</p>
              <p className="text-3xl font-extrabold">Rp {totalEarnings.toLocaleString('id-ID')}</p>
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-4">Pekerjaan Selesai</h2>
              {historyOrders.length === 0 ? (
                <div className="text-center py-10">
                  <div className="inline-block bg-gray-100 p-4 rounded-full mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  </div>
                  <p className="text-gray-500 font-medium">Belum ada riwayat pesanan.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {historyOrders.map(order => (
                    <div key={order.id} className="bg-white rounded-2xl shadow-sm p-4 border border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="bg-emerald-100 text-emerald-600 w-10 h-10 rounded-full flex items-center justify-center font-bold">
                          {(order.users?.name || 'P').charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{order.users?.name || 'Penumpang'}</p>
                          <span className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString('id-ID', {day: 'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900 text-sm">Rp {order.price.toLocaleString('id-ID')}</p>
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Selesai</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <BottomNav role="driver" />
    </div>
  )
}
