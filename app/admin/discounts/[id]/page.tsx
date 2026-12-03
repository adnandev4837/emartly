import { redirect } from 'next/navigation';

export default async function AdminDiscountDetailRedirectPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  redirect(`/admin/discounts/${params.id}/edit`);
}
