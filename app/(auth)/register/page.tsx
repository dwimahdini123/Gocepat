'use client'

import { signup } from '@/app/actions/auth'
import Link from 'next/link'
import { useState, useActionState } from 'react'

export default function RegisterPage() {
  const [role, setRole] = useState('customer')
  const [state, formAction, isPending] = useActionState(signup, undefined)

  return (
    <div className="flex min-h-screen bg-gray-50 overflow-hidden font-sans selection:bg-emerald-200">
      
      {/* Left Column: Branding (Swapped for Register) */}
      <div className="relative hidden w-0 flex-1 lg:block bg-emerald-900 overflow-hidden">
        <div className="absolute inset-0 h-full w-full object-cover opacity-40 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-emerald-500 via-emerald-900 to-slate-900"></div>
        
        {/* Animated decorative circles */}
        <div className="absolute top-1/4 -right-24 w-96 h-96 bg-cyan-500/20 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-400/20 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '2s' }}></div>
        
        <div className="absolute inset-0 flex flex-col justify-center px-16 lg:px-24 xl:px-32 z-10 animate-in fade-in slide-in-from-left-8 duration-1000 delay-300">
          <div className="flex items-center gap-2 mb-12">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-2xl">
              <span className="text-2xl text-emerald-600 font-black">G</span>
            </div>
            <span className="text-2xl font-black text-white">GoCepat</span>
          </div>
          
          <h1 className="text-4xl lg:text-5xl xl:text-6xl font-extrabold text-white leading-[1.1] mb-6 tracking-tight">
            Mulai Langkah<br/>Baru Bersama<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-200 to-white">
              GoCepat.
            </span>
          </h1>
          <p className="text-lg text-emerald-100/80 max-w-xl leading-relaxed">
            Daftar hari ini dan nikmati pengalaman transportasi modern. Jadilah bagian dari perubahan mobilitas di kota Anda.
          </p>
        </div>
      </div>

      {/* Right Column: Form */}
      <div className="flex flex-col justify-center flex-1 px-4 py-12 sm:px-6 lg:px-20 xl:px-24 z-10 bg-white shadow-2xl shadow-emerald-900/5 relative overflow-y-auto max-h-screen">
        <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none opacity-40">
           <div className="absolute -top-[10%] -right-[10%] w-[50%] h-[50%] bg-blue-50 blur-[100px] rounded-full animate-pulse"></div>
        </div>
        
        <div className="mx-auto w-full max-w-md relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700 py-8">
          
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
              <span className="text-xl text-white font-bold">G</span>
            </div>
            <span className="text-2xl font-black bg-gradient-to-r from-emerald-600 to-emerald-400 bg-clip-text text-transparent">GoCepat</span>
          </div>

          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Buat Akun Baru
          </h2>
          <p className="mt-2 text-sm text-gray-500 mb-8">
            Sudah punya akun?{' '}
            <Link href="/login" className="font-bold text-emerald-600 hover:text-emerald-500 transition-colors underline decoration-emerald-200 underline-offset-4 hover:decoration-emerald-500">
              Masuk ke sini
            </Link>
          </p>

          <form className="space-y-6" action={formAction}>
            {state?.error && (
              <div className="rounded-xl bg-red-50 p-4 border border-red-100 animate-in shake">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">{state.error}</h3>
                  </div>
                </div>
              </div>
            )}

            {/* Role Selection (Radio Cards) */}
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3">Mendaftar Sebagai</label>
              <div className="grid grid-cols-2 gap-4">
                <label className={`relative flex cursor-pointer rounded-2xl border bg-white p-4 shadow-sm hover:border-emerald-200 hover:bg-emerald-50/50 transition-all focus:outline-none ${role === 'customer' ? 'border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30' : 'border-gray-200'}`}>
                  <input type="radio" name="role" value="customer" className="sr-only" checked={role === 'customer'} onChange={() => setRole('customer')} />
                  <span className="flex flex-1">
                    <span className="flex flex-col">
                      <span className="block text-xl mb-1">🧍‍♂️</span>
                      <span className={`block text-sm font-bold ${role === 'customer' ? 'text-emerald-900' : 'text-gray-900'}`}>Penumpang</span>
                      <span className={`mt-1 flex items-center text-xs ${role === 'customer' ? 'text-emerald-700' : 'text-gray-500'}`}>Untuk bepergian</span>
                    </span>
                  </span>
                  <svg className={`h-5 w-5 text-emerald-600 ${role === 'customer' ? 'opacity-100' : 'opacity-0'} absolute top-4 right-4 transition-opacity`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" /></svg>
                </label>
                
                <label className={`relative flex cursor-pointer rounded-2xl border bg-white p-4 shadow-sm hover:border-blue-200 hover:bg-blue-50/50 transition-all focus:outline-none ${role === 'driver' ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-50/30' : 'border-gray-200'}`}>
                  <input type="radio" name="role" value="driver" className="sr-only" checked={role === 'driver'} onChange={() => setRole('driver')} />
                  <span className="flex flex-1">
                    <span className="flex flex-col">
                      <span className="block text-xl mb-1">🛵</span>
                      <span className={`block text-sm font-bold ${role === 'driver' ? 'text-blue-900' : 'text-gray-900'}`}>Mitra Driver</span>
                      <span className={`mt-1 flex items-center text-xs ${role === 'driver' ? 'text-blue-700' : 'text-gray-500'}`}>Hasilkan uang</span>
                    </span>
                  </span>
                  <svg className={`h-5 w-5 text-blue-600 ${role === 'driver' ? 'opacity-100' : 'opacity-0'} absolute top-4 right-4 transition-opacity`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" /></svg>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label htmlFor="name" className="block text-sm font-semibold text-gray-700">Nama Lengkap</label>
                <div className="mt-2 relative rounded-xl shadow-sm">
                  <input id="name" name="name" type="text" required
                    className="block w-full rounded-xl border-0 py-3.5 pl-4 text-gray-900 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm sm:leading-6 transition-all hover:ring-gray-300"
                    placeholder="Budi Santoso"
                  />
                </div>
              </div>
              
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700">Email Address</label>
                <div className="mt-2 relative rounded-xl shadow-sm">
                  <input id="email" name="email" type="email" required
                    className="block w-full rounded-xl border-0 py-3.5 pl-4 text-gray-900 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm sm:leading-6 transition-all hover:ring-gray-300"
                    placeholder="nama@email.com"
                  />
                </div>
              </div>
              
              <div>
                <label htmlFor="phone" className="block text-sm font-semibold text-gray-700">Nomor Telepon</label>
                <div className="mt-2 relative rounded-xl shadow-sm">
                  <input id="phone" name="phone" type="tel" required
                    className="block w-full rounded-xl border-0 py-3.5 pl-4 text-gray-900 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm sm:leading-6 transition-all hover:ring-gray-300"
                    placeholder="08123456789"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700">Password</label>
                <div className="mt-2 relative rounded-xl shadow-sm">
                  <input id="password" name="password" type="password" required minLength={6}
                    className="block w-full rounded-xl border-0 py-3.5 pl-4 text-gray-900 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm sm:leading-6 transition-all hover:ring-gray-300"
                    placeholder="Minimal 6 karakter"
                  />
                </div>
              </div>
            </div>

            {/* Driver specifics with slide down animation */}
            <div className={`overflow-hidden transition-all duration-500 ease-in-out ${role === 'driver' ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
              <div className="space-y-5 p-5 mt-2 bg-gradient-to-br from-blue-50 to-slate-50 rounded-2xl border border-blue-100/50 relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 rounded-l-2xl"></div>
                <p className="text-sm font-bold text-blue-900 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0"></path></svg>
                  Detail Kendaraan
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="vehicle_type" className="block text-xs font-semibold text-blue-800">Kategori Kendaraan</label>
                    <select id="vehicle_type" name="vehicle_type" required={role === 'driver'}
                      className="mt-1 block w-full rounded-xl border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-blue-200 focus:ring-2 focus:ring-inset focus:ring-blue-500 sm:text-sm transition-all bg-white/80 backdrop-blur-sm"
                    >
                      <option value="motorcycle">Motor (GoMotor)</option>
                      <option value="car">Mobil (GoMobil)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="plate_number" className="block text-xs font-semibold text-blue-800">Nomor Plat</label>
                    <input id="plate_number" name="plate_number" type="text" required={role === 'driver'}
                      className="mt-1 block w-full rounded-xl border-0 py-3 px-4 text-gray-900 ring-1 ring-inset ring-blue-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-500 sm:text-sm uppercase transition-all bg-white/80 backdrop-blur-sm"
                      placeholder="B 1234 ABC"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isPending}
                className="group relative flex w-full justify-center rounded-xl bg-gray-900 px-3 py-4 text-sm font-bold text-white shadow-lg shadow-gray-900/20 hover:bg-black hover:shadow-gray-900/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 transition-all disabled:opacity-70 disabled:cursor-not-allowed hover:-translate-y-0.5"
              >
                {isPending ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Memproses...
                  </span>
                ) : 'Daftar Sekarang'}
              </button>
            </div>
            
            <p className="text-xs text-center text-gray-400 mt-6">
              Dengan mendaftar, Anda menyetujui <a href="#" className="underline">Syarat & Ketentuan</a> serta <a href="#" className="underline">Kebijakan Privasi</a> kami.
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
