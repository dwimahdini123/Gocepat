'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { createClient } from '@/lib/supabase/client'
import { createFoodOrder } from '@/app/actions/food'
import toast from 'react-hot-toast'

const MapPicker = dynamic(() => import('@/app/merchant-register/MapPicker'), { 
  ssr: false,
  loading: () => (
    <div className="h-[200px] w-full bg-emerald-50/50 animate-pulse rounded-xl flex flex-col items-center justify-center text-emerald-500 gap-3 border border-emerald-100">
      <svg className="w-8 h-8 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
      <span className="font-bold text-xs tracking-widest uppercase">Memuat Peta...</span>
    </div>
  )
})

interface CheckoutClientProps {
  storeId: string
}

export default function CheckoutClient({ storeId }: CheckoutClientProps) {
  const router = useRouter()
  const supabase = createClient()
  
  const [store, setStore] = useState<any>(null)
  const [cartItems, setCartItems] = useState<{product: any, quantity: number}[]>([])
  const [loading, setLoading] = useState(true)
  
  const [destCoords, setDestCoords] = useState<{lat: number, lng: number} | undefined>(undefined)
  const [address, setAddress] = useState('')
  const [isDetecting, setIsDetecting] = useState(false)
  
  const [distanceKm, setDistanceKm] = useState(0)
  const [deliveryFee, setDeliveryFee] = useState(0)
  const [subtotal, setSubtotal] = useState(0)
  
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 1. Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedCart = sessionStorage.getItem('gofood_cart')
        if (!storedCart) {
          toast.error('Keranjang kosong')
          router.push(`/customer/food/${storeId}`)
          return
        }
        
        const parsedCart = JSON.parse(storedCart)
        if (parsedCart.storeId !== storeId) {
          toast.error('Toko tidak sesuai')
          router.push(`/customer/food/${storeId}`)
          return
        }

        // Fetch store
        const { data: storeData } = await supabase.from('stores').select('*').eq('id', storeId).single()
        setStore(storeData)

        // Fetch products
        const productIds = Object.keys(parsedCart.items)
        if (productIds.length === 0) {
          router.push(`/customer/food/${storeId}`)
          return
        }

        const { data: products } = await supabase
          .from('products')
          .select('*')
          .in('id', productIds)

        if (products) {
          const items = products.map(p => ({
            product: p,
            quantity: parsedCart.items[p.id]
          }))
          setCartItems(items)
          
          const total = items.reduce((acc, curr) => acc + (curr.product.harga * curr.quantity), 0)
          setSubtotal(total)
        }
        
        setLoading(false)
      } catch (e) {
        console.error(e)
        router.push('/customer/food')
      }
    }
    
    loadData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId])

  // 2. Reverse Geocode & Route Calculation when destCoords changes
  useEffect(() => {
    if (!destCoords || !store) return

    const calculateRoute = async () => {
      try {
        // Reverse Geocode
        const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${destCoords.lat}&lon=${destCoords.lng}&format=json`)
        const geoData = await geoRes.json()
        if (geoData && geoData.display_name) {
          setAddress(geoData.display_name)
        }

        // Hitung Jarak OSRM
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${store.lng},${store.lat};${destCoords.lng},${destCoords.lat}?overview=false`)
        const data = await res.json()
        if (data.code === 'Ok') {
          const distKm = data.routes[0].distance / 1000
          setDistanceKm(distKm)
          
          // Tarif GoMotor: base 10000 + (2500 * km)
          const fee = Math.round(10000 + (distKm * 2500))
          setDeliveryFee(fee)
        }
      } catch (error) {
        console.error("Gagal menghitung rute:", error)
      }
    }

    const timeoutId = setTimeout(() => {
      calculateRoute()
    }, 1000)

    return () => clearTimeout(timeoutId)
  }, [destCoords, store])

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation tidak didukung di browser ini.")
      return
    }
    setIsDetecting(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDestCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        })
        setIsDetecting(false)
      },
      (error) => {
        console.warn("Error GPS:", error.message)
        setIsDetecting(false)
      },
      { enableHighAccuracy: true, timeout: 5000 }
    )
  }

  const handleCheckout = async () => {
    if (!destCoords || !store) return
    setIsSubmitting(true)
    
    const items = cartItems.map(item => ({
      product_id: item.product.id,
      quantity: item.quantity
    }))

    const res = await createFoodOrder(
      store.id,
      store.lat,
      store.lng,
      destCoords.lat,
      destCoords.lng,
      deliveryFee,
      items
    )

    if (res.success) {
      toast.success('Pesanan berhasil dibuat!')
      sessionStorage.removeItem('gofood_cart')
      // Redirect ke dashboard untuk tracking
      router.push('/customer/dashboard')
    } else {
      toast.error('Gagal checkout: ' + res.error)
      setIsSubmitting(false)
    }
  }

  if (loading) return <div className="p-8 text-center">Memuat data pesanan...</div>

  const totalPayment = subtotal + deliveryFee

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-10 px-4 py-4 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
          <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
        </button>
        <h1 className="text-xl font-bold text-gray-900">Checkout Pesanan</h1>
      </header>

      <main className="flex-1 p-4 space-y-6 pb-32">
        {/* Store Info */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h2 className="font-bold text-gray-900 mb-1">Pesanan dari</h2>
          <p className="text-emerald-600 font-semibold">{store?.nama_toko}</p>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h2 className="font-bold text-gray-900 mb-4">Ringkasan Pesanan</h2>
          <div className="space-y-4">
            {cartItems.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-900">{item.quantity}x {item.product.nama_produk}</p>
                  <p className="text-xs text-gray-500">Rp {item.product.harga.toLocaleString('id-ID')} / item</p>
                </div>
                <p className="font-bold text-gray-900">Rp {(item.product.harga * item.quantity).toLocaleString('id-ID')}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between font-bold">
            <p>Subtotal Makanan</p>
            <p>Rp {subtotal.toLocaleString('id-ID')}</p>
          </div>
        </div>

        {/* Delivery Location */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-gray-900">Lokasi Pengantaran</h2>
            <button type="button" onClick={handleDetectLocation} disabled={isDetecting}
              className="text-xs text-orange-600 font-bold hover:text-orange-700 flex items-center gap-1 bg-orange-50 px-2 py-1 rounded"
            >
              {isDetecting ? 'Mendeteksi...' : '📍 Deteksi GPS'}
            </button>
          </div>
          
          <div className="mb-4">
            <textarea 
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Pilih lokasi di peta..."
              rows={2}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <MapPicker 
            defaultLocation={destCoords}
            onLocationSelect={(lat, lng) => setDestCoords({lat, lng})} 
          />
        </div>

        {/* Payment Summary */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h2 className="font-bold text-gray-900 mb-4">Detail Pembayaran</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <p>Harga Makanan</p>
              <p>Rp {subtotal.toLocaleString('id-ID')}</p>
            </div>
            <div className="flex justify-between text-gray-600">
              <p>Ongkos Kirim {distanceKm > 0 && `(${distanceKm.toFixed(1)} km)`}</p>
              <p>{deliveryFee > 0 ? `Rp ${deliveryFee.toLocaleString('id-ID')}` : '-'}</p>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Checkout Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100">
        <div className="flex justify-between items-center mb-3">
          <span className="font-bold text-gray-900 text-lg">Total Pembayaran</span>
          <span className="font-extrabold text-emerald-600 text-xl">Rp {totalPayment.toLocaleString('id-ID')}</span>
        </div>
        <button 
          onClick={handleCheckout}
          disabled={isSubmitting || !destCoords || deliveryFee === 0}
          className="w-full bg-emerald-600 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-emerald-600/30 flex items-center justify-center hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Memproses Pesanan...' : 'Pesan & Antar Sekarang'}
        </button>
      </div>
    </div>
  )
}
