'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import imageCompression from 'browser-image-compression'
import Image from 'next/image'
import { useRouter } from 'next/navigation'

export default function ProductManager({ initialProducts, storeId }: { initialProducts: any[], storeId: string }) {
  const [products, setProducts] = useState(initialProducts)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const [formData, setFormData] = useState({
    nama_produk: '',
    deskripsi: '',
    harga: '',
    stok: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    if (selectedFile.size > 2 * 1024 * 1024) {
      setError('Ukuran file maksimal 2MB sebelum kompresi.')
      return
    }

    try {
      setError('')
      const options = {
        maxSizeMB: 0.3, // 300KB
        maxWidthOrHeight: 800,
        useWebWorker: true,
      }
      const compressedFile = await imageCompression(selectedFile, options)
      setFile(compressedFile)
      setPreview(URL.createObjectURL(compressedFile))
    } catch (err) {
      console.error(err)
      setError('Gagal mengkompresi gambar.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      let foto_url = null

      if (file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${storeId}/${Date.now()}.${fileExt}`
        
        const { error: uploadError, data: uploadData } = await supabase.storage
          .from('product-images')
          .upload(fileName, file)

        if (uploadError) throw uploadError

        const { data: publicUrlData } = supabase.storage
          .from('product-images')
          .getPublicUrl(fileName)
          
        foto_url = publicUrlData.publicUrl
      }

      const { data: newProduct, error: insertError } = await supabase
        .from('products')
        .insert({
          store_id: storeId,
          nama_produk: formData.nama_produk,
          deskripsi: formData.deskripsi,
          harga: parseFloat(formData.harga),
          stok: parseInt(formData.stok) || 0,
          foto_url,
          is_available: true,
          is_deleted: false
        })
        .select()
        .single()

      if (insertError) throw insertError

      setProducts([newProduct, ...products])
      setIsModalOpen(false)
      setFormData({ nama_produk: '', deskripsi: '', harga: '', stok: '' })
      setFile(null)
      setPreview(null)
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Gagal menyimpan produk')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus produk ini?')) return

    try {
      const { error: deleteError } = await supabase
        .from('products')
        .update({ is_deleted: true })
        .eq('id', id)

      if (deleteError) throw deleteError

      setProducts(products.filter(p => p.id !== id))
      router.refresh()
    } catch (err) {
      console.error(err)
      alert('Gagal menghapus produk')
    }
  }

  const handleToggleAvailable = async (id: string, currentStatus: boolean) => {
    try {
      const { error: updateError } = await supabase
        .from('products')
        .update({ is_available: !currentStatus })
        .eq('id', id)

      if (updateError) throw updateError

      setProducts(products.map(p => p.id === id ? { ...p, is_available: !currentStatus } : p))
      router.refresh()
    } catch (err) {
      console.error(err)
      alert('Gagal mengupdate status produk')
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-900">Daftar Produk</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-gray-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-black hover:shadow-lg transition-all text-sm flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
          Tambah Produk
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product, idx) => (
          <div key={product.id} className={`bg-white rounded-3xl border ${product.is_available ? 'border-gray-200 shadow-sm' : 'border-gray-200 opacity-60'} overflow-hidden transition-all hover:shadow-md group`}>
            <div className="h-48 bg-gray-100 relative">
              {product.foto_url ? (
                <Image src={product.foto_url} alt={product.nama_produk} fill sizes="(max-width: 768px) 100vw, 300px" priority={idx === 0} className="object-cover" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                </div>
              )}
              <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => handleDelete(product.id)} className="w-8 h-8 bg-white/90 backdrop-blur rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 hover:text-red-600 shadow-sm transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
              </div>
            </div>
            <div className="p-5">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-gray-900 line-clamp-1">{product.nama_produk}</h3>
                <span className="font-black text-orange-500 whitespace-nowrap ml-2">Rp {product.harga.toLocaleString('id-ID')}</span>
              </div>
              <p className="text-sm text-gray-500 line-clamp-2 mb-4 min-h-[40px]">{product.deskripsi || 'Tidak ada deskripsi'}</p>
              
              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-sm font-semibold text-gray-600">Stok: {product.stok}</span>
                <button 
                  onClick={() => handleToggleAvailable(product.id, product.is_available)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${product.is_available ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >
                  {product.is_available ? 'Tersedia' : 'Habis'}
                </button>
              </div>
            </div>
          </div>
        ))}
        {products.length === 0 && (
          <div className="col-span-full bg-white p-12 rounded-3xl border border-dashed border-gray-200 text-center">
            <p className="text-gray-500 font-medium">Belum ada produk. Tambahkan menu pertama Anda!</p>
          </div>
        )}
      </div>

      {/* Modal Tambah Produk */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-900">Tambah Produk Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{error}</div>}
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nama Produk</label>
                <input type="text" required value={formData.nama_produk} onChange={e => setFormData({...formData, nama_produk: e.target.value})}
                  className="w-full rounded-xl border-gray-200 focus:border-orange-500 focus:ring-orange-500" placeholder="Nasi Goreng Spesial" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Harga (Rp)</label>
                  <input type="number" required min="0" value={formData.harga} onChange={e => setFormData({...formData, harga: e.target.value})}
                    className="w-full rounded-xl border-gray-200 focus:border-orange-500 focus:ring-orange-500" placeholder="25000" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Stok</label>
                  <input type="number" required min="0" value={formData.stok} onChange={e => setFormData({...formData, stok: e.target.value})}
                    className="w-full rounded-xl border-gray-200 focus:border-orange-500 focus:ring-orange-500" placeholder="50" />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Deskripsi</label>
                <textarea rows={2} value={formData.deskripsi} onChange={e => setFormData({...formData, deskripsi: e.target.value})}
                  className="w-full rounded-xl border-gray-200 focus:border-orange-500 focus:ring-orange-500" placeholder="Isi deskripsi makanan..." />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Foto Produk</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl hover:border-orange-400 transition-colors bg-gray-50">
                  <div className="space-y-1 text-center">
                    {preview ? (
                      <div className="relative w-32 h-32 mx-auto mb-4 rounded-lg overflow-hidden">
                        <Image src={preview} alt="Preview" fill className="object-cover" />
                      </div>
                    ) : (
                      <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    )}
                    <div className="flex text-sm text-gray-600 justify-center">
                      <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-bold text-orange-600 hover:text-orange-500 focus-within:outline-none">
                        <span>Upload foto</span>
                        <input id="file-upload" name="file-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                      </label>
                    </div>
                    <p className="text-xs text-gray-500">PNG, JPG up to 2MB (Auto-compress)</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button type="submit" disabled={isSubmitting} className="w-full flex justify-center py-3 px-4 rounded-xl text-sm font-bold text-white bg-gray-900 hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 disabled:opacity-70 disabled:cursor-not-allowed">
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
