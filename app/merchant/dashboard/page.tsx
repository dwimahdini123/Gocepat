import { createClient } from '@/lib/supabase/server'
import { toggleStoreStatus } from '@/app/actions/merchant'

export default async function MerchantDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null

  const { data: store } = await supabase
    .from('stores')
    .select('*')
    .eq('merchant_id', user.id)
    .single()

  if (!store) return null

  // Fetch pending food orders
  const { data: pendingOrders } = await supabase
    .from('orders')
    .select(`
      id, created_at, status, price,
      users (name, phone)
    `)
    .eq('store_id', store.id)
    .eq('order_type', 'food')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Dashboard Toko</h1>
        <p className="text-gray-500 mt-1">Ringkasan aktivitas dan status operasional toko Anda.</p>
      </div>

      {/* Status Card */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Status Operasional</h2>
          <p className="text-sm text-gray-500">Tentukan apakah toko siap menerima pesanan.</p>
        </div>
        
        <form action={toggleStoreStatus} className="flex items-center gap-4 bg-gray-50 p-2 rounded-2xl border border-gray-200">
          <input type="hidden" name="store_id" value={store.id} />
          <input type="hidden" name="current_status" value={store.is_open ? 'open' : 'closed'} />
          
          <span className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${!store.is_open ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500'}`}>
            Tutup
          </span>
          <button type="submit" className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 ${store.is_open ? 'bg-orange-500' : 'bg-gray-300'}`}>
            <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${store.is_open ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
          <span className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${store.is_open ? 'bg-orange-100 text-orange-700 shadow-sm border border-orange-200' : 'text-gray-500'}`}>
            Buka
          </span>
        </form>
      </div>

      {/* Active Orders */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Pesanan Masuk (Baru)</h2>
          <span className="bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full">
            {pendingOrders?.length || 0} Menunggu
          </span>
        </div>
        
        {pendingOrders && pendingOrders.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {pendingOrders.map((order: any) => (
              <div key={order.id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">ID: {order.id.slice(0, 8)}</span>
                    <h3 className="font-bold text-gray-900">{order.users?.name}</h3>
                  </div>
                  <span className="text-lg font-black text-orange-500">Rp {order.price.toLocaleString('id-ID')}</span>
                </div>
                {/* Nanti bisa ditambah order_items list di sini jika diperlukan pada Tahap B */}
                <div className="mt-4 pt-4 border-t border-gray-50 flex justify-end gap-2">
                   {/* Tombol aksi untuk merchant (misal: Terima Pesanan) akan dibuat di Tahap C/D */}
                   <span className="text-sm font-semibold text-gray-400 bg-gray-50 px-4 py-2 rounded-xl">Menunggu Driver</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-12 rounded-3xl border border-dashed border-gray-200 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Belum Ada Pesanan</h3>
            <p className="text-gray-500 max-w-sm">Pesanan makanan yang masuk akan otomatis muncul di sini secara real-time.</p>
          </div>
        )}
      </div>
    </div>
  )
}
