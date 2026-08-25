import { createClient } from '@/lib/supabase/server'
import ProductManager from './ProductManager'
import { redirect } from 'next/navigation'

export default async function ProductsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('merchant_id', user.id)
    .single()

  if (!store) redirect('/')

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('store_id', store.id)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Kelola Produk</h1>
        <p className="text-gray-500 mt-1">Tambahkan menu makanan atau produk yang Anda jual.</p>
      </div>

      <ProductManager initialProducts={products || []} storeId={store.id} />
    </div>
  )
}
