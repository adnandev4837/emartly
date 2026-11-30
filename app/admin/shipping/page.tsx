import { redirect } from 'next/navigation';

export default function AdminShippingRedirectPage() {
  redirect('/admin/settings?tab=shipping');
}
