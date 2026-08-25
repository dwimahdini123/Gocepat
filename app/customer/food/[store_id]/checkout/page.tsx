import CheckoutClient from './CheckoutClient'

export default async function CheckoutPage({ params }: { params: Promise<{ store_id: string }> }) {
  const { store_id } = await params
  
  return <CheckoutClient storeId={store_id} />
}
