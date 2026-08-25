'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import { logout } from '@/app/actions/auth'
import { toggleDriverApproval, fetchAdminData, toggleStoreApproval } from '@/app/actions/admin'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'users' | 'drivers' | 'merchants' | 'orders'>('drivers')
  
  const [users, setUsers] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [merchants, setMerchants] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    
    const res = await fetchAdminData()
    if (!res.success) {
      toast.error('Gagal mengambil data admin: ' + res.error)
    } else {
      setUsers(res.users || [])
      setDrivers(res.drivers || [])
      setMerchants(res.stores || [])
      setOrders(res.orders || [])
    }
      
    setLoading(false)
  }

  const handleApproveDriver = async (driverId: string, currentStatus: boolean) => {
    toast.loading('Memproses...', { id: 'approve' })
    const res = await toggleDriverApproval(driverId, currentStatus)
    
    if (!res.success) {
      toast.error('Gagal: ' + res.error, { id: 'approve' })
    } else {
      toast.success('Status driver berhasil diubah.', { id: 'approve' })
      fetchData()
    }
  }

  const handleApproveStore = async (storeId: string, currentStatus: boolean) => {
    toast.loading('Memproses...', { id: 'approve-store' })
    const res = await toggleStoreApproval(storeId, currentStatus)
    
    if (!res.success) {
      toast.error('Gagal: ' + res.error, { id: 'approve-store' })
    } else {
      toast.success('Status toko berhasil diubah.', { id: 'approve-store' })
      fetchData()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-emerald-700 text-white shadow-md px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">Admin Panel - GoCepat</h1>
        </div>
        <form action={logout}>
          <button type="submit" className="text-sm font-medium hover:bg-emerald-800 transition-colors bg-emerald-600 px-4 py-2 rounded-lg">
            Keluar
          </button>
        </form>
      </header>

      <main className="flex-1 p-6 max-w-6xl mx-auto w-full">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <button 
            onClick={() => setActiveTab('drivers')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'drivers' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Manajemen Driver
          </button>
          <button 
            onClick={() => setActiveTab('merchants')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'merchants' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Manajemen UMKM
          </button>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'orders' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Semua Transaksi
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'users' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Pelanggan
          </button>
        </div>

        {loading ? (
          <div className="text-center py-10 text-gray-500">Memuat data...</div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
            {activeTab === 'drivers' && (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="p-4 font-semibold text-gray-600">Nama Driver</th>
                    <th className="p-4 font-semibold text-gray-600">Kendaraan</th>
                    <th className="p-4 font-semibold text-gray-600">Plat</th>
                    <th className="p-4 font-semibold text-gray-600">Rating</th>
                    <th className="p-4 font-semibold text-gray-600">Status</th>
                    <th className="p-4 font-semibold text-gray-600 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {drivers.map(driver => (
                    <tr key={driver.user_id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="p-4">{driver.users?.name || '-'}</td>
                      <td className="p-4">{driver.vehicle_type === 'car' ? 'Mobil' : 'Motor'}</td>
                      <td className="p-4 uppercase">{driver.plate_number}</td>
                      <td className="p-4 text-yellow-500 font-medium">★ {driver.rating?.toFixed(1) || '-'}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${driver.is_approved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {driver.is_approved ? 'Disetujui' : 'Pending'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button 
                          onClick={() => handleApproveDriver(driver.user_id, driver.is_approved)}
                          className={`text-sm px-4 py-2 min-h-[44px] rounded-lg font-medium flex items-center justify-center ${driver.is_approved ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                        >
                          {driver.is_approved ? 'Cabut Akses' : 'Setujui Akses'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}

            {activeTab === 'merchants' && (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="p-4 font-semibold text-gray-600">Nama Toko</th>
                    <th className="p-4 font-semibold text-gray-600">Pemilik</th>
                    <th className="p-4 font-semibold text-gray-600">Kategori</th>
                    <th className="p-4 font-semibold text-gray-600">Alamat</th>
                    <th className="p-4 font-semibold text-gray-600">Rating</th>
                    <th className="p-4 font-semibold text-gray-600">Status</th>
                    <th className="p-4 font-semibold text-gray-600 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {merchants.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-gray-500">Belum ada merchant yang mendaftar</td>
                    </tr>
                  ) : (
                    merchants.map(store => (
                      <tr key={store.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="p-4 font-bold">{store.nama_toko}</td>
                        <td className="p-4">
                          <div className="text-sm">{store.users?.name || '-'}</div>
                          <div className="text-xs text-gray-500">{store.users?.phone || '-'}</div>
                        </td>
                        <td className="p-4">{store.kategori}</td>
                        <td className="p-4 text-sm max-w-xs truncate" title={store.alamat}>{store.alamat}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-1 bg-orange-50 px-2 py-1 rounded text-xs font-bold text-orange-700 w-fit">
                            <span>★</span> {store.rating ? Number(store.rating).toFixed(1) : '0.0'}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${store.is_approved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {store.is_approved ? 'Disetujui' : 'Pending'}
                          </span>
                        </td>
                        <td className="p-4 text-right flex flex-col gap-2 items-end">
                          <button 
                            onClick={() => handleApproveStore(store.id, store.is_approved)}
                            className={`text-sm px-4 py-2 min-h-[44px] rounded-lg font-medium flex items-center justify-center w-full max-w-[120px] ${store.is_approved ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                          >
                            {store.is_approved ? 'Cabut Izin' : 'Setujui Toko'}
                          </button>
                          <a href={`https://www.google.com/maps/search/?api=1&query=${store.lat},${store.lng}`} target="_blank" rel="noreferrer" className="text-xs text-blue-500 hover:underline min-h-[44px] flex items-center pr-2">
                            Lihat Peta
                          </a>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            )}

            {activeTab === 'orders' && (
              <>
                <div className="p-4 bg-gray-100 text-xs font-mono mb-4 flex flex-col gap-1 rounded-xl">
                  <span>Debug Orders Count: {orders.length}</span>
                  <span>Session Active: {loading ? 'Checking...' : (users.length >= 0 ? 'Yes' : 'No')}</span>
                </div>
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="p-4 font-semibold text-gray-600">ID Pesanan</th>
                      <th className="p-4 font-semibold text-gray-600">Tipe</th>
                      <th className="p-4 font-semibold text-gray-600">Pelanggan</th>
                      <th className="p-4 font-semibold text-gray-600">Tanggal</th>
                      <th className="p-4 font-semibold text-gray-600">Harga</th>
                      <th className="p-4 font-semibold text-gray-600">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-gray-500">Tidak ada transaksi ditemukan</td>
                      </tr>
                    ) : (
                      orders.map(order => (
                        <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="p-4 text-xs text-gray-500">{order.id.split('-')[0]}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${order.order_type === 'food' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                              {order.order_type === 'food' ? 'Food' : 'Ride'}
                            </span>
                          </td>
                          <td className="p-4">{order.customer?.name || '-'}</td>
                          <td className="p-4 text-sm">{new Date(order.created_at).toLocaleString('id-ID')}</td>
                          <td className="p-4 font-medium text-gray-900">Rp {order.price.toLocaleString('id-ID')}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold 
                              ${order.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 
                                order.status === 'cancelled' ? 'bg-red-100 text-red-700' : 
                                'bg-blue-100 text-blue-700'}`}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'users' && (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[400px]">
                  <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="p-4 font-semibold text-gray-600">Nama</th>
                    <th className="p-4 font-semibold text-gray-600">Email</th>
                    <th className="p-4 font-semibold text-gray-600">No. Telepon</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="p-4 font-medium">{user.name || '-'}</td>
                      <td className="p-4 text-gray-600">{user.email}</td>
                      <td className="p-4">{user.phone || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
