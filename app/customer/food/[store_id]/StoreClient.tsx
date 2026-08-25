'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Product {
  id: string
  nama_produk: string
  deskripsi: string
  harga: number
  foto_url: string
  stok: number
}

interface Store {
  id: string
  nama_toko: string
  kategori: string
  alamat: string
  lat: number
  lng: number
}

export default function StoreClient({ store, products }: { store: Store, products: Product[] }) {
  const router = useRouter()
  // Cart state: { product_id: quantity }
  const [cart, setCart] = useState<Record<string, number>>({})

  const addToCart = (productId: string, maxStock: number) => {
    setCart(prev => {
      const current = prev[productId] || 0
      if (current >= maxStock) return prev // Can't add more than stock
      return { ...prev, [productId]: current + 1 }
    })
  }

  const removeFromCart = (productId: string) => {
    setCart(prev => {
      const current = prev[productId] || 0
      if (current <= 1) {
        const newCart = { ...prev }
        delete newCart[productId]
        return newCart
      }
      return { ...prev, [productId]: current - 1 }
    })
  }

  const totalItems = Object.values(cart).reduce((a, b) => a + b, 0)
  
  const totalPrice = Object.entries(cart).reduce((total, [productId, quantity]) => {
    const product = products.find(p => p.id === productId)
    return total + (product ? product.harga * quantity : 0)
  }, 0)

  const handleCheckout = () => {
    // Save cart to localStorage/sessionStorage for the checkout page
    sessionStorage.setItem('gofood_cart', JSON.stringify({
      storeId: store.id,
      items: cart
    }))
    router.push(`/customer/food/${store.id}/checkout`)
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50 pb-24 font-sans">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10 px-4 py-4 flex items-center gap-3">
        <Link href="/customer/food" className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
          <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
        </Link>
        <div className="flex-1 truncate">
          <h1 className="text-xl font-bold text-gray-900 truncate">{store.nama_toko}</h1>
          <p className="text-xs text-gray-500 font-medium">{store.kategori}</p>
        </div>
      </header>

      {/* Product List */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {products.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            Belum ada menu di toko ini.
          </div>
        ) : (
          products.map(product => {
            const qtyInCart = cart[product.id] || 0
            const isOutOfStock = product.stok === 0

            return (
              <div key={product.id} className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-4 ${isOutOfStock ? 'opacity-60' : ''}`}>
                <div className="w-24 h-24 bg-gray-200 rounded-xl overflow-hidden shrink-0">
                  {product.foto_url ? (
                    <img src={product.foto_url} alt={product.nama_produk} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-100 flex items-center justify-center text-2xl">🍲</div>
                  )}
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900 line-clamp-2 leading-tight">{product.nama_produk}</h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{product.deskripsi}</p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <span className="font-bold text-emerald-600">Rp {product.harga.toLocaleString('id-ID')}</span>
                      <p className="text-[10px] text-gray-400">Sisa stok: {product.stok}</p>
                    </div>
                    
                    {/* Add/Minus Controls */}
                    {isOutOfStock ? (
                      <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded">Habis</span>
                    ) : (
                      <div className="flex items-center gap-3">
                        {qtyInCart > 0 ? (
                          <>
                            <button 
                              onClick={() => removeFromCart(product.id)}
                              className="w-11 h-11 rounded-full border border-orange-500 text-orange-500 flex items-center justify-center hover:bg-orange-50 font-bold text-lg"
                            >-</button>
                            <span className="font-bold text-gray-900 w-6 text-center">{qtyInCart}</span>
                            <button 
                              onClick={() => addToCart(product.id, product.stok)}
                              disabled={qtyInCart >= product.stok}
                              className="w-11 h-11 rounded-full bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600 font-bold text-lg disabled:opacity-50"
                            >+</button>
                          </>
                        ) : (
                          <button 
                            onClick={() => addToCart(product.id, product.stok)}
                            className="bg-orange-50 text-orange-600 border border-orange-200 font-bold px-4 py-3 min-h-[44px] rounded-full hover:bg-orange-100"
                          >
                            Tambah
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </main>

      {/* Floating Cart Button */}
      {totalItems > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-white via-white to-transparent pb-8">
          <button 
            onClick={handleCheckout}
            className="w-full bg-emerald-600 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-emerald-600/30 flex items-center justify-between hover:bg-emerald-700 transition-all hover:-translate-y-1 active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <span className="bg-white/20 px-3 py-1 rounded-lg">{totalItems} item</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Checkout</span>
              <span>Rp {totalPrice.toLocaleString('id-ID')}</span>
            </div>
          </button>
        </div>
      )}
    </div>
  )
}
