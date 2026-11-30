import { redirect } from 'next/navigation';

export const revalidate = 0;

export default async function AdminCheckoutSettingsPage() {
  redirect('/admin/settings?tab=checkout');
}
