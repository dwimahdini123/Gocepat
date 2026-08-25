'use client'

import { useState, useCallback, useEffect } from 'react'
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

const VEHICLE_RATES = {
  motorcycle: { base: 10000, perKm: 2500 },
  car: { base: 15000, perKm: 5000 }
}

interface OrderHistory {
  id: string;
  created_at: string;
  price: number;
  status: string;
}

export default function CustomerDashboard() {
  const [historyOrders, setHistoryOrders] = useState<OrderHistory[]>([])
  const [supabase] = useState(() => createClient())

  const [pickupInput, setPickupInput] = useState('')
  const [destInput, setDestInput] = useState('')
  
  const [pickupCoords, setPickupCoords] = useState<[number, number] | null>(null)
  const [destCoords, setDestCoords] = useState<[number, number] | null>(null)
  
  const [routeCoords, setRouteCoords] = useState<[number, number][]>([])
  const [distance, setDistance] = useState<number>(0)
  const [duration, setDuration] = useState<number>(0) // in minutes
  const [price, setPrice] = useState<number>(0)
  const [vehicleType, setVehicleType] = useState<'motorcycle'|'car'>('motorcycle')
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [userId, setUserId] = useState<string | null>(null)

  const [orderStatus, setOrderStatus] = useState<'idle'|'searching'|'accepted'|'heading_to_pickup'|'in_progress'>('idle')
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null)
  const [assignedDriverId, setAssignedDriverId] = useState<string | null>(null)
  const [driverLocation, setDriverLocation] = useState<[number, number] | null>(null)

  // Rating State (Driver)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [orderToRate, setOrderToRate] = useState<string | null>(null)
  const [driverToRate, setDriverToRate] = useState<string | null>(null)
  const [ratingVal, setRatingVal] = useState(5)
  const [reviewText, setReviewText] = useState('')

  // Rating State (Store)
  const [showStoreRatingModal, setShowStoreRatingModal] = useState(false)
  const [storeToRate, setStoreToRate] = useState<string | null>(null)
  const [storeRatingVal, setStoreRatingVal] = useState(5)
  const [storeReviewText, setStoreReviewText] = useState('')


  // Fetch History on Mount
  useEffect(() => {
    const fetchHistory = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        // Cek order aktif
        const { data: activeOrder } = await supabase
          .from('orders')
          .select('*')
          .eq('customer_id', user.id)
          .in('status', ['pending', 'accepted', 'heading_to_pickup', 'in_progress'])
          .order('created_at', { ascending: false })
          .limit(1)
          .single()

        if (activeOrder) {
          setCurrentOrderId(activeOrder.id)
          setOrderStatus(activeOrder.status === 'pending' ? 'searching' : activeOrder.status)
          setPrice(activeOrder.price)
          setPickupCoords([activeOrder.pickup_lat, activeOrder.pickup_lng])
          setDestCoords([activeOrder.destination_lat, activeOrder.destination_lng])
          if (activeOrder.driver_id) {
            setAssignedDriverId(activeOrder.driver_id)
          }
        }

        // Cek riwayat
        const { data: history } = await supabase
          .from('orders')
          .select('id, created_at, price, status')
          .eq('customer_id', user.id)
          .in('status', ['completed', 'cancelled'])
          .order('created_at', { ascending: false })
          
        if (history) setHistoryOrders(history)
      }
    }
    fetchHistory()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Realtime listener for active order
  useEffect(() => {
    if (!currentOrderId) return

    const channel = supabase
      .channel(`order-${currentOrderId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${currentOrderId}` },
        (payload) => {
          const updatedOrder = payload.new
          if (updatedOrder.status === 'accepted') {
            toast.dismiss('search-driver')
            setOrderStatus('accepted')
            if (updatedOrder.driver_id) setAssignedDriverId(updatedOrder.driver_id)
            toast.success('Hore! Driver telah ditemukan dan sedang menuju ke lokasi Anda!')
          } else if (updatedOrder.status === 'heading_to_pickup') {
            setOrderStatus('heading_to_pickup')
            toast.success('Driver telah sampai di titik jemput!')
          } else if (updatedOrder.status === 'in_progress') {
            setOrderStatus('in_progress')
            toast.success('Perjalanan dimulai. Semoga selamat sampai tujuan!')
          } else if (updatedOrder.status === 'completed') {
            toast.success('Perjalanan Selesai! Terima kasih telah menggunakan GoCepat.')
            setOrderToRate(updatedOrder.id)
            setDriverToRate(updatedOrder.driver_id)
            if (updatedOrder.order_type === 'food' && updatedOrder.store_id) {
              setStoreToRate(updatedOrder.store_id)
            } else {
              setStoreToRate(null)
            }
            setShowRatingModal(true)
            resetOrderState()
            // Refresh history
            setHistoryOrders(prev => [{
              id: updatedOrder.id,
              created_at: updatedOrder.created_at,
              price: updatedOrder.price,
              status: updatedOrder.status
            }, ...prev])
          } else if (updatedOrder.status === 'cancelled') {
            toast.dismiss('search-driver')
            toast.error('Pesanan dibatalkan oleh Driver.')
            resetOrderState()
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [currentOrderId, supabase])

  // Realtime listener for driver location
  useEffect(() => {
    if (!assignedDriverId) return

    // Fetch initial driver location
    const fetchInitialDriverLocation = async () => {
      const { data } = await supabase
        .from('drivers')
        .select('current_lat, current_lng')
        .eq('user_id', assignedDriverId)
        .single()
      if (data && data.current_lat && data.current_lng) {
        setDriverLocation([data.current_lat, data.current_lng])
      }
    }
    fetchInitialDriverLocation()

    const driverChannel = supabase
      .channel(`driver-${assignedDriverId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'drivers', filter: `user_id=eq.${assignedDriverId}` },
        (payload) => {
          if (payload.new.current_lat && payload.new.current_lng) {
            setDriverLocation([payload.new.current_lat, payload.new.current_lng])
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(driverChannel)
    }
  }, [assignedDriverId, supabase])

  const resetOrderState = () => {
    setOrderStatus('idle')
    setCurrentOrderId(null)
    setAssignedDriverId(null)
    setDriverLocation(null)
    setPickupInput('')
    setDestInput('')
    setDestCoords(null)
    setRouteCoords([])
    setDistance(0)
    setDuration(0)
    setPrice(0)
    setVehicleType('motorcycle')
  }

  const handleLocationInit = useCallback(async (lat: number, lng: number) => {
    if (!pickupCoords && pickupInput === '') {
      setPickupCoords([lat, lng])
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
        const data = await res.json()
        if (data && data.display_name) {
          setPickupInput(data.display_name)
        } else {
          setPickupInput(`${lat.toFixed(5)}, ${lng.toFixed(5)}`)
        }
      } catch (e) {
        setPickupInput(`${lat.toFixed(5)}, ${lng.toFixed(5)}`)
      }
    }
  }, [pickupCoords, pickupInput])

  const submitRating = async () => {
    if (!orderToRate || !driverToRate) return;
    try {
      // 1. Update order
      const { error: err1 } = await supabase
        .from('orders')
        .update({ rating: ratingVal, review: reviewText })
        .eq('id', orderToRate)
      
      if (err1) throw err1;

      // 2. Recalculate average rating for driver
      const { data: allRatings, error: err2 } = await supabase
        .from('orders')
        .select('rating')
        .eq('driver_id', driverToRate)
        .not('rating', 'is', null)

      if (!err2 && allRatings) {
        const sum = allRatings.reduce((acc, curr) => acc + (curr.rating || 0), 0);
        const avg = sum / allRatings.length;
        
        await supabase
          .from('drivers')
          .update({ rating: avg })
          .eq('user_id', driverToRate);
      }

      toast.success('Terima kasih atas penilaian Anda untuk driver!')
      setShowRatingModal(false)
      
      // Jika pesanan food, lanjut ke rating toko
      if (storeToRate) {
        setShowStoreRatingModal(true)
      } else {
        setOrderToRate(null)
      }
      setDriverToRate(null)
      setReviewText('')
      setRatingVal(5)
    } catch (err: any) {
      toast.error('Gagal mengirim rating: ' + err.message)
    }
  }

  const submitStoreRating = async () => {
    if (!orderToRate || !storeToRate) return;
    try {
      const { error } = await supabase.rpc('rate_store', {
        p_order_id: orderToRate,
        p_rating: storeRatingVal,
        p_review: storeReviewText
      });
      if (error) throw error;

      toast.success('Terima kasih atas ulasan restoran Anda!')
    } catch (err: any) {
      toast.error('Gagal mengirim rating toko: ' + err.message)
    } finally {
      setShowStoreRatingModal(false)
      setOrderToRate(null)
      setStoreToRate(null)
      setStoreRatingVal(5)
      setStoreReviewText('')
    }
  }

  const geocode = async (address: string) => {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`)
    const data = await res.json()
    if (data && data.length > 0) {
      return [parseFloat(data[0].lat), parseFloat(data[0].lon)] as [number, number]
    }
    throw new Error(`Alamat "${address}" tidak ditemukan`)
  }

  const reverseGeocode = async (lat: number, lng: number) => {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
    const data = await res.json()
    if (data && data.display_name) {
      return data.display_name
    }
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
  }

  const calculateRoute = async (start: [number, number], end: [number, number]) => {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`)
    const data = await res.json()
    if (data.code !== 'Ok') throw new Error("Gagal menghitung rute")
    const route = data.routes[0]
    const distanceKm = route.distance / 1000
    const durationMin = Math.ceil(route.duration / 60)
    const coords = route.geometry.coordinates.map((c: any) => [c[1], c[0]])
    return { distanceKm, durationMin, coords }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      let start = pickupCoords
      let end = destCoords

      if (pickupInput.trim() !== '') {
        start = await geocode(pickupInput)
        setPickupCoords(start)
      }
      if (destInput.trim() === '') throw new Error("Tujuan tidak boleh kosong")
      
      end = await geocode(destInput)
      setDestCoords(end)
      if (!start) throw new Error("Lokasi penjemputan belum ditentukan")

      const { distanceKm, durationMin, coords } = await calculateRoute(start, end)
      setRouteCoords(coords)
      setDistance(distanceKm)
      setDuration(durationMin)
      // Harga di-update saat vehicleType berubah
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  const handleMapClick = async (lat: number, lng: number) => {
    if (orderStatus !== 'idle') return

    setLoading(true)
    setError('')
    try {
      const addressName = await reverseGeocode(lat, lng)
      setDestInput(addressName)
      setDestCoords([lat, lng])

      const start = pickupCoords
      if (start) {
        const { distanceKm, durationMin, coords } = await calculateRoute(start, [lat, lng])
        setRouteCoords(coords)
        setDistance(distanceKm)
        setDuration(durationMin)
      }
    } catch (err: any) {
      setError('Gagal mendapatkan rute dari lokasi yang diklik.')
    } finally {
      setLoading(false)
    }
  }

  const handleOrder = async () => {
    if (!pickupCoords || !destCoords || price === 0) return
    
    setOrderStatus('searching')
    setError('')
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) throw new Error("Gagal mengambil data user")
      
      const { data: order, error: insertError } = await supabase
        .from('orders')
        .insert({
          customer_id: user.id,
          pickup_lat: pickupCoords[0],
          pickup_lng: pickupCoords[1],
          destination_lat: destCoords[0],
          destination_lng: destCoords[1],
          price: price,
          status: 'pending',
          vehicle_type: vehicleType
        })
        .select()
        .single()
        
      if (insertError) throw new Error(insertError.message)
      setCurrentOrderId(order.id)
      toast.loading('Mencari driver di sekitar Anda...', { id: 'search-driver', duration: 15000 })
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat memesan')
      setOrderStatus('idle')
    }
  }

  const handleCancelOrder = async () => {
    if (!currentOrderId) return
    if (!confirm('Anda yakin ingin membatalkan pesanan ini?')) return
    
    setLoading(true)
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelled' })
        .eq('id', currentOrderId)
        
      if (error) throw new Error(error.message)
      
      // Jika sukses, realtime listener akan menangkap 'cancelled' dan me-reset state
      toast.success('Pesanan berhasil dibatalkan.')
    } catch (err: any) {
      toast.error('Gagal membatalkan: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen flex-col bg-gray-100 relative overflow-hidden pb-16">
      
      {/* Header Floating */}
      <div className="absolute top-0 left-0 right-0 z-40 p-4 pt-safe pointer-events-none">
        <div className="bg-white/90 backdrop-blur-md shadow-lg rounded-full px-5 py-3 inline-block pointer-events-auto border border-white/20">
          <h1 className="text-xl font-extrabold text-emerald-600 tracking-tight">GoCepat</h1>
        </div>
      </div>

      {/* Map Background */}
      <div className="absolute inset-0 z-0 h-full w-full">
        <DynamicMap 
          pickup={pickupCoords}
          destination={destCoords}
          routeCoordinates={routeCoords}
          driverLocation={driverLocation}
          onLocationInit={handleLocationInit}
          onMapClick={handleMapClick}
        />
      </div>

      {/* Bottom Sheet Card */}
      <div className="absolute bottom-16 left-0 right-0 z-40 flex justify-center p-4">
        <div className="bg-white w-full max-w-lg rounded-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.3)] overflow-hidden transition-all duration-300 transform">
          <div className="p-6 max-h-[80vh] overflow-y-auto">


              {orderStatus === 'idle' ? (
                <>
                  <div className="flex gap-4 mb-6">
                    <div className="flex-1 bg-emerald-50 text-emerald-800 p-4 rounded-2xl flex flex-col items-center justify-center border-2 border-emerald-500 shadow-sm cursor-default">
                       <span className="text-3xl mb-1">🏍️</span>
                       <span className="font-bold text-sm">GoRide / Car</span>
                    </div>
                    <Link href="/customer/food" className="flex-1 bg-white text-gray-700 p-4 rounded-2xl flex flex-col items-center justify-center border-2 border-gray-100 hover:border-orange-500 hover:bg-orange-50 hover:text-orange-700 shadow-sm transition-all hover:-translate-y-1">
                       <span className="text-3xl mb-1">🍔</span>
                       <span className="font-bold text-sm">GoUMKM</span>
                    </Link>
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 mb-4 shrink-0">Mau ke mana hari ini?</h2>
                  
                  <form onSubmit={handleSearch} className="space-y-4 shrink-0">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Titik Jemput</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={pickupInput}
                          onChange={(e) => setPickupInput(e.target.value)}
                          placeholder="Lokasi penjemputan" 
                          disabled={orderStatus !== 'idle'}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500 bg-white text-gray-900 disabled:bg-gray-100" 
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if ('geolocation' in navigator) {
                              toast.loading('Mencari lokasi...', { id: 'gps' })
                              navigator.geolocation.getCurrentPosition(
                                async (pos) => {
                                  const lat = pos.coords.latitude
                                  const lng = pos.coords.longitude
                                  try {
                                    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
                                    const data = await res.json()
                                    setPickupInput(data.display_name || 'Lokasi Saya')
                                    setPickupCoords([lat, lng])
                                    toast.success('Lokasi ditemukan!', { id: 'gps' })
                                  } catch(e) {}
                                },
                                (err) => {
                                  toast.dismiss('gps')
                                  if (err.code === 1) { // PERMISSION_DENIED
                                    toast.error('Akses lokasi ditolak. Ketuk ikon gembok 🔒 di samping URL bar, pilih "Permissions", lalu izinkan "Location".', { duration: 6000 })
                                  } else if (err.code === 2) { // POSITION_UNAVAILABLE
                                    toast.error('Sinyal GPS tidak tersedia. Pastikan fitur Lokasi di HP Anda menyala.')
                                  } else if (err.code === 3) { // TIMEOUT
                                    toast.error('Waktu pencarian lokasi habis. Coba cari area terbuka agar sinyal lebih kuat.')
                                  } else {
                                    toast.error('Gagal: ' + err.message)
                                  }
                                },
                                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
                              )
                            } else {
                              toast.error('Browser tidak mendukung GPS')
                            }
                          }}
                          className="shrink-0 bg-emerald-100 text-emerald-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-emerald-200"
                        >
                          📍 GPS Saya
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tujuan (Ketik / Klik Peta)</label>
                      <input 
                        type="text" 
                        value={destInput}
                        onChange={(e) => setDestInput(e.target.value)}
                        placeholder="Masukkan lokasi tujuan (contoh: Monas)" 
                        required
                        disabled={orderStatus !== 'idle'}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500 bg-white text-gray-900 disabled:bg-gray-100" 
                      />
                    </div>
                    
                    {error && (
                      <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">
                        {error}
                      </div>
                    )}

                    <button 
                      type="submit" 
                      disabled={loading || orderStatus !== 'idle'}
                      className="w-full bg-emerald-600 text-white font-medium py-3 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
                    >
                      {loading && <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>}
                      {loading ? 'Menghitung rute...' : 'Cari Rute & Harga'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="mb-2 shrink-0 animate-in fade-in duration-300">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Pesanan Aktif</h2>
                  <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-700 border border-gray-200 space-y-3">
                     <div className="flex gap-3 items-start">
                       <span className="text-emerald-500 text-lg mt-0.5">📍</span>
                       <div className="truncate">
                         <span className="block text-xs text-gray-500 font-medium">Jemput di</span>
                         <span className="font-semibold block truncate">{pickupInput || 'Titik Jemput'}</span>
                       </div>
                     </div>
                     <div className="flex gap-3 items-start">
                       <span className="text-blue-500 text-lg mt-0.5">🏁</span>
                       <div className="truncate">
                         <span className="block text-xs text-gray-500 font-medium">Tujuan</span>
                         <span className="font-semibold block truncate">{destInput || 'Lokasi Tujuan'}</span>
                       </div>
                     </div>
                  </div>
                </div>
              )}

              {/* State 2: Rute Ditemukan, Menunggu Konfirmasi Order */}
              {routeCoords.length > 0 && orderStatus === 'idle' && (
                <div className="mt-6 pt-6 border-t border-gray-100 pb-4 animate-in slide-in-from-bottom-4 duration-300">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg">Pilih Kendaraan</h3>
                      <p className="text-gray-500 text-sm">{distance.toFixed(1)} km • {duration} mnt</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <button 
                      onClick={() => {
                        setVehicleType('motorcycle')
                        setPrice(Math.round(VEHICLE_RATES.motorcycle.base + (distance * VEHICLE_RATES.motorcycle.perKm)))
                      }}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${vehicleType === 'motorcycle' ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500 ring-opacity-20' : 'border-gray-200 bg-white hover:border-emerald-200'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl">🏍️</span>
                      </div>
                      <p className="font-bold text-gray-900">GoMotor</p>
                      <p className="text-sm font-semibold text-emerald-600">Rp {Math.round(VEHICLE_RATES.motorcycle.base + (distance * VEHICLE_RATES.motorcycle.perKm)).toLocaleString('id-ID')}</p>
                    </button>
                    <button 
                      onClick={() => {
                        setVehicleType('car')
                        setPrice(Math.round(VEHICLE_RATES.car.base + (distance * VEHICLE_RATES.car.perKm)))
                      }}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${vehicleType === 'car' ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500 ring-opacity-20' : 'border-gray-200 bg-white hover:border-emerald-200'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-2xl">🚗</span>
                      </div>
                      <p className="font-bold text-gray-900">GoMobil</p>
                      <p className="text-sm font-semibold text-emerald-600">Rp {Math.round(VEHICLE_RATES.car.base + (distance * VEHICLE_RATES.car.perKm)).toLocaleString('id-ID')}</p>
                    </button>
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={() => {
                        setRouteCoords([])
                        setDestInput('')
                        setDistance(0)
                        setPrice(0)
                      }}
                      className="w-1/3 bg-gray-100 text-gray-700 font-bold py-3.5 px-4 rounded-xl hover:bg-gray-200 transition-colors"
                    >
                      Batal
                    </button>
                    <button 
                      onClick={handleOrder}
                      disabled={price === 0}
                      className="w-2/3 bg-gray-900 text-white font-bold py-3.5 px-4 rounded-xl hover:bg-black shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      Pesan Sekarang
                    </button>
                  </div>
                </div>
              )}

              {/* State 3: Order Berjalan */}
              {orderStatus !== 'idle' && (
                <div className="mt-6 pt-6 border-t border-gray-100 pb-4">
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-gray-600 text-sm font-medium">Total Harga</span>
                    <span className="text-2xl font-bold text-emerald-600">Rp {price.toLocaleString('id-ID')}</span>
                  </div>
                  
                  <div className="space-y-3">
                    <button 
                      type="button" 
                      disabled={true}
                      className="w-full bg-gray-900 text-white font-medium py-3 rounded-lg opacity-50 flex justify-center items-center gap-2"
                    >
                      {orderStatus === 'searching' && (
                        <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                      )}
                      {orderStatus === 'searching' ? 'Mencari Driver...' : 
                       orderStatus === 'accepted' ? 'Driver Menuju Lokasi!' : 
                       orderStatus === 'heading_to_pickup' ? 'Driver Telah Sampai!' :
                       orderStatus === 'in_progress' ? 'Dalam Perjalanan' :
                       'Pesanan Selesai'}
                    </button>

                    {(orderStatus === 'accepted' || orderStatus === 'in_progress') && (
                      <div className="flex items-center justify-center p-3 mt-4 bg-emerald-50 rounded-lg border border-emerald-100">
                        <span className="relative flex h-3 w-3 mr-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                        <span className="text-sm font-medium text-emerald-800">
                          {orderStatus === 'accepted' ? '📍 Driver sedang bergerak menuju lokasi Anda' : '📍 Driver sedang mengantar Anda ke tujuan'}
                        </span>
                      </div>
                    )}
                    
                    {orderStatus === 'searching' && (
                      <button 
                        type="button"
                        onClick={handleCancelOrder}
                        disabled={loading}
                        className="w-full bg-red-50 text-red-600 font-medium py-3 rounded-lg hover:bg-red-100 transition-colors"
                      >
                        Batalkan Pesanan
                      </button>
                    )}
                  </div>
                  
                  {(orderStatus === 'accepted' || orderStatus === 'heading_to_pickup' || orderStatus === 'in_progress') && currentOrderId && (
                    <button 
                      type="button"
                      onClick={() => setShowChat(true)}
                      className="mt-3 w-full bg-blue-50 text-blue-600 font-bold py-3 rounded-xl hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="text-xl">💬</span> Chat dengan Driver
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

      <BottomNav role="customer" />
      
      {/* CHAT MODAL */}
      {showChat && currentOrderId && userId && (
        <ChatBox 
          orderId={currentOrderId} 
          currentUserId={userId} 
          onClose={() => setShowChat(false)} 
        />
      )}
      {/* RATING MODAL */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm text-center max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Beri Penilaian Driver</h3>
            <p className="text-sm text-gray-500 mb-6">Bagaimana pengalaman perjalanan Anda?</p>
            
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button 
                  key={star} 
                  onClick={() => setRatingVal(star)}
                  className={`text-4xl transition-colors ${star <= ratingVal ? 'text-yellow-400' : 'text-gray-200'}`}
                >
                  ★
                </button>
              ))}
            </div>

            <textarea 
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Tulis ulasan singkat (opsional)..."
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm mb-6 focus:ring-emerald-500 focus:border-emerald-500"
              rows={3}
            />

            <button 
              onClick={submitRating}
              className="w-full bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Kirim Penilaian
            </button>
            <button 
              onClick={() => {
                setShowRatingModal(false)
                if (storeToRate) setShowStoreRatingModal(true)
                else setOrderToRate(null)
                setDriverToRate(null)
              }}
              className="w-full mt-2 text-gray-500 font-medium py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      )}

      {/* STORE RATING MODAL */}
      {showStoreRatingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm text-center max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Beri Penilaian Restoran</h3>
            <p className="text-sm text-gray-500 mb-6">Bagaimana kualitas makanan dan pelayanan tokonya?</p>
            
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button 
                  key={star} 
                  onClick={() => setStoreRatingVal(star)}
                  className={`text-4xl transition-colors ${star <= storeRatingVal ? 'text-orange-400' : 'text-gray-200'}`}
                >
                  ★
                </button>
              ))}
            </div>

            <textarea 
              value={storeReviewText}
              onChange={(e) => setStoreReviewText(e.target.value)}
              placeholder="Tulis ulasan tentang makanan (opsional)..."
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm mb-6 focus:ring-orange-500 focus:border-orange-500"
              rows={3}
            />

            <button 
              onClick={submitStoreRating}
              className="w-full bg-orange-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-orange-700 transition-colors"
            >
              Kirim Penilaian
            </button>
            <button 
              onClick={() => {
                setShowStoreRatingModal(false)
                setOrderToRate(null)
                setStoreToRate(null)
              }}
              className="w-full mt-2 text-gray-500 font-medium py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
