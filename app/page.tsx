import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data: userData, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (error) {
      console.error('Error fetching user role in page.tsx:', error.message)
    }

    const role = userData?.role || 'customer'
    if (role === 'admin') redirect('/admin/dashboard')
    if (role === 'driver') redirect('/driver/dashboard')
    if (role === 'merchant') redirect('/merchant/dashboard')
    redirect('/customer/dashboard')
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-gray-50 overflow-hidden font-sans">
      {/* Background Decorative Blobs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-emerald-300 opacity-20 blur-[100px] rounded-full animate-pulse"></div>
        <div className="absolute top-[30%] -right-[10%] w-[40%] h-[40%] bg-blue-300 opacity-20 blur-[100px] rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-[20%] left-[20%] w-[60%] h-[60%] bg-emerald-400 opacity-20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 w-full px-6 py-4 flex justify-between items-center backdrop-blur-md bg-white/50 border-b border-white/20 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
            <span className="text-xl text-white font-bold">G</span>
          </div>
          <span className="text-2xl font-black bg-gradient-to-r from-emerald-600 to-emerald-400 bg-clip-text text-transparent">GoCepat</span>
        </div>
        <div className="flex gap-3">
          <Link href="/login" className="px-5 py-2.5 text-emerald-700 font-semibold hover:bg-emerald-50 rounded-full transition-all">
            Masuk
          </Link>
          <Link href="/register" className="px-5 py-2.5 bg-gray-900 text-white font-semibold rounded-full shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
            Daftar
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-20">
        <div className="max-w-3xl w-full flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-emerald-100 shadow-sm mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-sm font-semibold text-emerald-700">GoCepat Kini Hadir di Kota Anda</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 tracking-tight leading-[1.1] mb-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
            Melangkah Lebih Jauh,<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-blue-500">
              Tanpa Batas.
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-500 mb-10 max-w-2xl leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
            Pesan transportasi andalan Anda dengan mudah. 
            Perjalanan aman, nyaman, dan transparan bersama GoCepat.
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4 w-full animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            <Link href="/register?role=customer" className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-emerald-700 hover:shadow-xl hover:shadow-emerald-200 hover:-translate-y-1 transition-all group">
              <span>Pesan Sekarang</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
            </Link>
            <Link href="/register?role=driver" className="flex items-center justify-center gap-2 bg-white text-gray-900 border-2 border-gray-100 px-8 py-4 rounded-2xl font-bold hover:border-gray-200 hover:bg-gray-50 transition-all">
              <span>Jadi Mitra Driver</span>
            </Link>
            <Link href="/merchant-register" className="flex items-center justify-center gap-2 bg-orange-50 text-orange-600 border-2 border-orange-200 px-8 py-4 rounded-2xl font-bold hover:border-orange-300 hover:bg-orange-100 transition-all">
              <span>Buka Toko GoFood</span>
            </Link>
          </div>
        </div>

        {/* Feature Cards Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl mt-24">
          {[
            { icon: '🚀', title: 'Cepat & Tanggap', desc: 'Sistem pintar kami mencarikan driver terdekat dalam hitungan detik.' },
            { icon: '🛡️', title: 'Aman & Nyaman', desc: 'Setiap perjalanan dipantau secara real-time untuk keamanan Anda.' },
            { icon: '💸', title: 'Harga Transparan', desc: 'Tanpa biaya tersembunyi. Tahu pasti berapa yang harus Anda bayar.' }
          ].map((feature, i) => (
            <div key={i} className="bg-white/60 backdrop-blur-xl border border-white/40 p-6 rounded-3xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all animate-in fade-in slide-in-from-bottom-12" style={{ animationDelay: `${400 + (i*100)}ms` }}>
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-gray-500">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
