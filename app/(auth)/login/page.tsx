'use client'

import { login } from '@/app/actions/auth'
import Link from 'next/link'
import { useActionState } from 'react'

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, undefined)

  return (
    <div className="flex min-h-screen bg-gray-50 overflow-hidden font-sans selection:bg-emerald-200">
      {/* Left Column: Form */}
      <div className="flex flex-col justify-center flex-1 px-4 py-12 sm:px-6 lg:px-20 xl:px-24 z-10 bg-white shadow-2xl shadow-emerald-900/5 clip-path-right relative">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-40">
           <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-emerald-100 blur-[80px] rounded-full animate-pulse"></div>
        </div>
        
        <div className="mx-auto w-full max-w-sm lg:w-96 relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
              <span className="text-xl text-white font-bold">G</span>
            </div>
            <span className="text-2xl font-black bg-gradient-to-r from-emerald-600 to-emerald-400 bg-clip-text text-transparent">GoCepat</span>
          </div>

          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Selamat Datang Kembali
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Belum punya akun?{' '}
            <Link href="/register" className="font-bold text-emerald-600 hover:text-emerald-500 transition-colors underline decoration-emerald-200 underline-offset-4 hover:decoration-emerald-500">
              Daftar sekarang
            </Link>
          </p>

          <form className="mt-8 space-y-6" action={formAction}>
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

            <div className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700">Email Address</label>
                <div className="mt-2 relative rounded-xl shadow-sm">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="block w-full rounded-xl border-0 py-3.5 pl-4 pr-10 text-gray-900 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm sm:leading-6 transition-all hover:ring-gray-300"
                    placeholder="nama@email.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700">Password</label>
                <div className="mt-2 relative rounded-xl shadow-sm">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="block w-full rounded-xl border-0 py-3.5 pl-4 pr-10 text-gray-900 ring-1 ring-inset ring-gray-200 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-emerald-600 sm:text-sm sm:leading-6 transition-all hover:ring-gray-300"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input id="remember-me" name="remember-me" type="checkbox" className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600" />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">Ingat saya</label>
              </div>
              <div className="text-sm leading-6">
                <a href="#" className="font-semibold text-emerald-600 hover:text-emerald-500">Lupa password?</a>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isPending}
                className="group relative flex w-full justify-center rounded-xl bg-emerald-600 px-3 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 hover:shadow-emerald-500/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-all disabled:opacity-70 disabled:cursor-not-allowed hover:-translate-y-0.5"
              >
                {isPending ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Memproses...
                  </span>
                ) : 'Masuk Sekarang'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Right Column: Branding */}
      <div className="relative hidden w-0 flex-1 lg:block bg-slate-900 overflow-hidden">
        <div className="absolute inset-0 h-full w-full object-cover opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-900 via-slate-900 to-black"></div>
        
        {/* Animated decorative circles */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute bottom-1/4 -left-24 w-72 h-72 bg-blue-500/20 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '2s' }}></div>
        
        <div className="absolute inset-0 flex flex-col justify-center px-16 lg:px-24 xl:px-32 z-10 animate-in fade-in zoom-in-95 duration-1000 delay-300">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/10 shadow-sm mb-8 backdrop-blur-md w-fit">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-sm font-semibold text-emerald-100">Ekosistem Pintar GoCepat</span>
          </div>
          
          <h1 className="text-4xl lg:text-5xl xl:text-6xl font-extrabold text-white leading-[1.1] mb-6 tracking-tight">
            Perjalanan Anda,<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
              Prioritas Utama.
            </span>
          </h1>
          <p className="text-lg text-slate-300 max-w-xl leading-relaxed">
            Bergabunglah dengan ribuan pengguna dan mitra pengemudi yang telah mempercayakan mobilitas harian mereka kepada platform tercepat dan teraman di kota Anda.
          </p>
          
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 max-w-md">
            <div>
              <p className="text-3xl font-black text-white">50k+</p>
              <p className="text-sm text-slate-400 font-medium mt-1">Pengguna Aktif</p>
            </div>
            <div>
              <p className="text-3xl font-black text-white">4.9/5</p>
              <p className="text-sm text-slate-400 font-medium mt-1">Rating Kepuasan</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
