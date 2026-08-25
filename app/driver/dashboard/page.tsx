'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import BottomNav from '@/components/BottomNav'
import ChatBox from '@/components/ChatBox'
import toast from 'react-hot-toast'

const DynamicMap = dynamic(() => import('@/components/Map/CustomerMap'), { 
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-emerald-50/50 animate-pulse flex flex-col items-center justify-center text-emerald-500 gap-3">
      <svg className="w-10 h-10 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
      <span className="font-bold text-sm tracking-widest uppercase">Memuat Peta...</span>
    </div>
  )
})

interface Order {
  id: string;
  customer_id: string;
  pickup_lat: number;
  pickup_lng: number;
  destination_lat: number;
  destination_lng: number;
  price: number;
  status: string;
  created_at: string;
  users?: { name: string };
  order_type?: string;
  store_id?: string;
  delivery_fee?: number;
}

export default function DriverDashboard() {
  const [orders, setOrders] = useState<Order[]>([])
  const [historyOrders, setHistoryOrders] = useState<Order[]>([])
  const [myOrder, setMyOrder] = useState<Order | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [driverCoords, setDriverCoords] = useState<[number, number] | null>(null)
  const [isApproved, setIsApproved] = useState(false)
  const [vehicleType, setVehicleType] = useState<string>('motorcycle')
  const [showChat, setShowChat] = useState(false)
  const [foodDetails, setFoodDetails] = useState<any>(null)
  
  const [loading, setLoading] = useState(true)
  const [driverId, setDriverId] = useState<string | null>(null)
  const [supabase] = useState(() => createClient())

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setDriverId(user.id)
        
        // 0. Cek approval status
        const { data: driverData } = await supabase
          .from('drivers')
          .select('is_approved, vehicle_type')
          .eq('user_id', user.id)
          .single()
          
        if (driverData) {
          setIsApproved(!!driverData.is_approved)
          setVehicleType(driverData.vehicle_type || 'motorcycle')
        }

        // 1. Cek order aktif
        const { data: activeOrder } = await supabase
          .from('orders')
          .select('*, users(name)')
          .eq('driver_id', user.id)
          .in('status', ['accepted', 'heading_to_pickup', 'in_progress'])
          .single()
          
        if (activeOrder) {
          setMyOrder(activeOrder)
        } else {
          // 2. Ambil pending orders
          const { data: pendingOrders } = await supabase
            .from('orders')
            .select('*, users(name)')
            .eq('status', 'pending')
            .eq('vehicle_type', driverData?.vehicle_type || 'motorcycle')
            .order('created_at', { ascending: false })
            
          if (pendingOrders) setOrders(pendingOrders)
        }

        // 3. Ambil history (completed)
        const { data: completedOrders } = await supabase
          .from('orders')
          .select('*, users(name)')
          .eq('driver_id', user.id)
          .eq('status', 'completed')
          .order('completed_at', { ascending: false })
          
        if (completedOrders) setHistoryOrders(completedOrders)
      }
      setLoading(false)
    }
    
    init()

    let watchId: number;
    let lastUpdate = 0;

    if (isOnline && 'geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setDriverCoords([lat, lng]);

          // Update DB with throttle (every 5 seconds)
          const now = Date.now();
          if (now - lastUpdate > 5000 && driverId) {
            lastUpdate = now;
            await supabase
              .from('drivers')
              .update({ current_lat: lat, current_lng: lng, is_online: true })
              .eq('user_id', driverId);
          }
        },
        (err) => console.error("Error watching position", err),
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
    } else if (!isOnline && driverId) {
      // Set offline in DB
      supabase.from('drivers').update({ is_online: false }).eq('user_id', driverId).then();
    }

    const channel = supabase
      .channel('public:orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        async (payload) => {
          if (payload.eventType === 'INSERT' && payload.new.status === 'pending' && payload.new.vehicle_type === vehicleType) {
            const { data: userData } = await supabase.from('users').select('name').eq('id', payload.new.customer_id).single()
            const newOrder = { ...payload.new, users: userData } as Order
            setOrders(prev => [newOrder, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            if (payload.new.status !== 'pending') {
              setOrders(prev => prev.filter(o => o.id !== payload.new.id))
            }
            if (payload.new.status === 'cancelled') {
              setMyOrder(prev => {
                if (prev && prev.id === payload.new.id) {
                  toast.error('Yah, pesanan telah dibatalkan oleh penumpang.')
                  return null
                }
                return prev
              })
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
      if (watchId) navigator.geolocation.clearWatch(watchId)
    }
  }, [supabase, isOnline, driverId, vehicleType])

  useEffect(() => {
    if (myOrder && myOrder.order_type === 'food') {
      const fetchFoodDetails = async () => {
        const { data: store } = await supabase.from('stores').select('nama_toko').eq('id', myOrder.store_id).single()
        const { data: items } = await supabase.from('order_items').select('quantity, price_at_order, products(nama_produk)').eq('order_id', myOrder.id)
        setFoodDetails({ storeName: store?.nama_toko, items: items || [] })
      }
      fetchFoodDetails()
    } else {
      setFoodDetails(null)
    }
  }, [myOrder, supabase])

  const acceptOrder = async (order: Order) => {
    if (!driverId || !isApproved) return
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status: 'accepted', driver_id: driverId })
        .eq('id', order.id)
        .eq('status', 'pending') // Proteksi race condition
        .select()
        .single()
      
      if (!error && data) {
        setMyOrder({ ...order, status: 'accepted' })
        toast.success('Order berhasil diterima!')
      } else {
        toast.error('Gagal menerima: Order mungkin sudah diambil driver lain.')
      }
    } catch (err) {
      console.error(err)
    }
  }

  const updateOrderStatus = async (status: string) => {
    if (!myOrder) return
    
    let updateData: any = { status }
    if (status === 'completed') {
      updateData.completed_at = new Date().toISOString()
    }

    const { error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', myOrder.id)
      
    if (!error) {
      if (status === 'completed') {
        setHistoryOrders(prev => [{ ...myOrder, status: 'completed' }, ...prev])
        setMyOrder(null)
        toast.success('Order selesai! Kerja bagus.')
      } else if (status === 'cancelled') {
        setMyOrder(null)
        toast.error('Order berhasil dibatalkan.')
      } else {
        setMyOrder({ ...myOrder, status })
        toast.success(`Status diubah menjadi: ${status === 'heading_to_pickup' ? 'Sudah Sampai' : 'Sedang Perjalanan'}`)
      }
    } else {
      toast.error('Gagal mengubah status: ' + error.message)
    }
  }

  const totalEarnings = historyOrders.reduce((sum, order) => sum + Number(order.price), 0)

  return (
    <div className="flex h-screen flex-col bg-gray-100 relative overflow-hidden pb-16">
      
      {/* Header Floating */}
      <div className="absolute top-0 left-0 right-0 z-40 p-4 pt-safe pointer-events-none flex justify-between items-start">
        <div className="bg-white/90 backdrop-blur-md shadow-lg rounded-full px-5 py-3 inline-block pointer-events-auto border border-white/20">
          <h1 className="text-xl font-extrabold text-emerald-600 tracking-tight">GoDriver</h1>
        </div>
        
        {/* Toggle Online */}
        <div className="bg-white/90 backdrop-blur-md shadow-lg rounded-full px-4 py-3 pointer-events-auto border border-white/20 flex items-center gap-3">
          <span className="text-sm font-bold text-gray-700">{isOnline ? 'Online' : 'Offline'}</span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" checked={isOnline} onChange={(e) => setIsOnline(e.target.checked)} />
            <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
          </label>
        </div>
      </div>

      {/* Map Background */}
      <div className="absolute inset-0 z-0 h-full w-full">
        <DynamicMap 
          pickup={myOrder ? [myOrder.pickup_lat, myOrder.pickup_lng] : null}
          destination={myOrder ? [myOrder.destination_lat, myOrder.destination_lng] : null}
          routeCoordinates={[]} 
          driverLocation={driverCoords}
          onLocationInit={() => {}}
        />
      </div>

      {/* Bottom Sheet Card */}
      <div className="absolute bottom-16 left-0 right-0 z-40 flex justify-center p-4 pointer-events-none">
        <div className="bg-white w-full max-w-lg rounded-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.3)] overflow-hidden transition-all duration-300 transform pointer-events-auto">
          <div className="p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex flex-col h-full">
              {isOnline && !myOrder && isApproved && (
                <div className="flex justify-center mb-6">
                  <div className="bg-emerald-100 text-emerald-800 text-xs font-bold px-4 py-2 rounded-full flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Mencari Penumpang...
                  </div>
                </div>
              )}
              {(!isOnline || !isApproved) && !myOrder && (
                <div className="flex justify-center mb-6">
                  <div className="bg-gray-100 text-gray-500 text-xs font-bold px-4 py-2 rounded-full">
                    {!isApproved ? 'Akun belum disetujui admin' : 'Anda sedang offline'}
                  </div>
                </div>
              )}
              {myOrder ? (
                <div>
                  <h2 className="text-lg font-semibold text-emerald-600 mb-4 flex items-center gap-2 shrink-0">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    Order Aktif {myOrder.order_type === 'food' ? '🍔 GoFood' : '🏍️ GoRide'}
                  </h2>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 shrink-0">
                    <div className="flex justify-between items-start mb-4">
                      <p className="font-semibold text-gray-900">
                        {myOrder.order_type === 'food' 
                          ? `Antar Pesanan ke ${myOrder.users?.name || 'Customer'}` 
                          : `Antar ${myOrder.users?.name || 'Penumpang'}`}
                      </p>
                      <span className="bg-emerald-100 text-emerald-800 text-sm font-bold px-3 py-1 rounded-full">Rp {myOrder.price.toLocaleString('id-ID')}</span>
                    </div>

                    {myOrder.order_type === 'food' && foodDetails && (
                      <div className="mb-4 bg-white p-3 rounded-lg border border-gray-100">
                        <p className="text-xs font-bold text-gray-500 mb-2">AMBIL DI: <span className="text-orange-600">{foodDetails.storeName}</span></p>
                        <ul className="text-sm space-y-1">
                          {foodDetails.items?.map((item: any, idx: number) => (
                            <li key={idx} className="flex justify-between">
                              <span>{item.quantity}x {item.products?.nama_produk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    <div className="space-y-3">
                      {myOrder.status === 'accepted' && (
                        <button 
                          type="button"
                          onClick={() => updateOrderStatus('heading_to_pickup')}
                          className="w-full bg-emerald-600 text-white font-medium py-3 rounded-lg hover:bg-emerald-700 transition-colors"
                        >
                          {myOrder.order_type === 'food' ? 'Sudah Tiba di Restoran' : 'Saya Sudah Sampai di Titik Jemput'}
                        </button>
                      )}
                      
                      {myOrder.status === 'heading_to_pickup' && (
                        <button 
                          type="button"
                          onClick={() => updateOrderStatus('in_progress')}
                          className="w-full bg-blue-600 text-white font-medium py-3 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          {myOrder.order_type === 'food' ? 'Mulai Antar Pesanan' : 'Mulai Perjalanan'}
                        </button>
                      )}
                      
                      {myOrder.status === 'in_progress' && (
                        <button 
                          type="button"
                          onClick={() => updateOrderStatus('completed')}
                          className="w-full bg-gray-900 text-white font-medium py-3 rounded-lg hover:bg-black transition-colors"
                        >
                          Selesaikan Order
                        </button>
                      )}

                      <button 
                        type="button"
                        onClick={() => updateOrderStatus('cancelled')}
                        className="w-full bg-red-50 text-red-600 font-medium py-2 rounded-lg hover:bg-red-100 transition-colors text-sm mt-2"
                      >
                        Batalkan Order
                      </button>

                      {myOrder.status !== 'completed' && myOrder.status !== 'cancelled' && (
                        <button 
                          type="button"
                          onClick={() => setShowChat(true)}
                          className="mt-2 w-full bg-blue-50 text-blue-600 font-bold py-2 rounded-lg hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
                        >
                          <span className="text-lg">💬</span> Chat Penumpang
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 shrink-0">Permintaan Masuk</h2>
                  <div className="space-y-4">
                    {loading ? (
                      <p className="text-center text-gray-500 text-sm py-8 shrink-0">Memuat order...</p>
                    ) : !isApproved ? (
                      <div className="text-center py-8 shrink-0">
                        <div className="inline-block bg-amber-100 p-4 rounded-full mb-3">
                          <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                        </div>
                        <p className="text-amber-600 font-medium text-sm">Akun belum disetujui</p>
                        <p className="text-gray-500 text-xs mt-1">Harap tunggu admin menyetujui akun Anda.</p>
                      </div>
                    ) : orders.length === 0 ? (
                      <div className="text-center py-8 shrink-0">
                        <div className="inline-block bg-gray-100 p-4 rounded-full mb-3">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        </div>
                        <p className="text-gray-500 text-sm">Belum ada permintaan masuk...</p>
                      </div>
                    ) : (
                      orders.map(order => (
                        <div key={order.id} className="border border-gray-200 rounded-xl p-4 hover:border-emerald-300 transition-colors bg-white shadow-sm shrink-0">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className="bg-blue-50 text-blue-600 p-2 rounded-full">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 text-sm">{order.users?.name || 'Customer'}</p>
                                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${order.order_type === 'food' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                  {order.order_type === 'food' ? '🍔 GoFood' : '🏍️ GoRide'}
                                </span>
                              </div>
                            </div>
                            <span className="bg-emerald-100 text-emerald-800 text-sm font-bold px-2 py-1 rounded">Rp {order.price.toLocaleString('id-ID')}</span>
                          </div>
                          
                          <button 
                            type="button"
                            onClick={() => acceptOrder(order)}
                            className="w-full bg-emerald-600 text-white font-medium py-2 rounded-lg hover:bg-emerald-700 transition-colors text-sm"
                          >
                            Terima Order
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <BottomNav role="driver" />

      {/* CHAT MODAL */}
      {showChat && myOrder && driverId && (
        <ChatBox 
          orderId={myOrder.id} 
          currentUserId={driverId} 
          onClose={() => setShowChat(false)} 
        />
      )}
    </div>
  )
}
