import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) redirect('/login')

  const { data: userData, error } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()
    
  if (error) {
    console.error('Error fetching user role in admin/layout.tsx:', error.message)
  }
    
  const role = userData?.role || 'customer'
  
  if (role !== 'admin') {
    redirect('/')
  }

  return <>{children}</>
}
