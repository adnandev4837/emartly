import { NextRequest, NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import prisma from '@/lib/database/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim();

    if (!query || query.length < 2) {
      return NextResponse.json({
        products: [],
        orders: [],
        customers: [],
        discounts: [],
      });
    }

    const [products, orders, customers, discounts, collections, pages, staff] = await Promise.all([
      prisma.product.findMany({
        where: {
          storeId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { vendor: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          status: true,
          vendor: true,
          images: { select: { url: true }, take: 1 },
        },
        take: 5,
      }),
      prisma.order.findMany({
        where: {
          storeId,
          OR: [
            { orderNumber: { contains: query, mode: 'insensitive' } },
            { guestEmail: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          orderNumber: true,
          totalPrice: true,
          financialStatus: true,
          fulfillmentStatus: true,
          createdAt: true,
        },
        take: 5,
      }),
      prisma.customer.findMany({
        where: {
          storeId,
          OR: [
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { phone: { contains: query, mode: 'insensitive' } },
            { tags: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          ordersCount: true,
        },
        take: 5,
      }),
      prisma.discount.findMany({
        where: {
          storeId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { code: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          code: true,
          category: true,
          method: true,
          isActive: true,
        },
        take: 5,
      }),
      prisma.collection.findMany({
        where: {
          storeId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { handle: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          handle: true,
          description: true,
        },
        take: 5,
      }),
      prisma.page.findMany({
        where: {
          storeId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { handle: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          handle: true,
          isPublished: true,
        },
        take: 5,
      }),
      prisma.user.findMany({
        where: {
          storeMembers: { some: { storeId } },
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: { select: { name: true } },
        },
        take: 5,
      }),
    ]);

    const mappedProducts = products.map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: p.vendor ? `Vendor: ${p.vendor}` : p.status,
      url: `/admin/products/${p.id}`,
      status: p.status,
      image: p.images[0]?.url || null,
    }));

    const mappedOrders = orders.map((o) => ({
      id: o.id,
      title: o.orderNumber,
      subtitle: `$${Number(o.totalPrice).toFixed(2)} • ${o.financialStatus}`,
      url: `/admin/orders/${o.id}`,
      status: o.fulfillmentStatus,
    }));

    const mappedCustomers = customers.map((c) => ({
      id: c.id,
      title: `${c.firstName} ${c.lastName}`.trim() || c.email,
      subtitle: `${c.email} • ${c.ordersCount} orders`,
      url: `/admin/customers/${c.id}`,
    }));

    const mappedDiscounts = discounts.map((d) => ({
      id: d.id,
      title: d.title,
      subtitle: d.code ? `Code: ${d.code}` : `Automatic ${d.category}`,
      url: `/admin/discounts/${d.id}`,
      status: d.isActive ? 'Active' : 'Disabled',
    }));

    const mappedCollections = collections.map((col) => ({
      id: col.id,
      title: col.title,
      subtitle: `/collections/${col.handle}`,
      url: `/admin/collections/${col.id}`,
    }));

    const mappedPages = pages.map((pg) => ({
      id: pg.id,
      title: pg.title,
      subtitle: `CMS Page · /pages/${pg.handle}`,
      url: `/admin/pages`,
      status: pg.isPublished ? 'Published' : 'Draft',
    }));

    const mappedStaff = staff.map((s) => ({
      id: s.id,
      title: s.name,
      subtitle: `${s.email} (${s.role.name})`,
      url: `/admin/settings?tab=staff`,
    }));

    // Unified results array matching gclass-dev format
    const results = [
      ...mappedProducts.map((p) => ({
        id: `prod-${p.id}`,
        title: p.title,
        subtitle: p.subtitle,
        category: 'Product',
        href: p.url,
      })),
      ...mappedOrders.map((o) => ({
        id: `ord-${o.id}`,
        title: `Order ${o.title}`,
        subtitle: o.subtitle,
        category: 'Order',
        href: o.url,
      })),
      ...mappedCustomers.map((c) => ({
        id: `cust-${c.id}`,
        title: c.title,
        subtitle: c.subtitle,
        category: 'Customer',
        href: c.url,
      })),
      ...mappedDiscounts.map((d) => ({
        id: `disc-${d.id}`,
        title: d.title,
        subtitle: d.subtitle,
        category: 'Discount',
        href: d.url,
      })),
      ...mappedCollections.map((col) => ({
        id: `col-${col.id}`,
        title: col.title,
        subtitle: col.subtitle,
        category: 'Collection',
        href: col.url,
      })),
      ...mappedPages.map((pg) => ({
        id: `page-${pg.id}`,
        title: pg.title,
        subtitle: pg.subtitle,
        category: 'Page',
        href: pg.url,
      })),
      ...mappedStaff.map((s) => ({
        id: `staff-${s.id}`,
        title: s.title,
        subtitle: s.subtitle,
        category: 'Staff',
        href: s.url,
      })),
    ];

    return NextResponse.json({
      results,
      products: mappedProducts,
      orders: mappedOrders,
      customers: mappedCustomers,
      discounts: mappedDiscounts,
      collections: mappedCollections,
      pages: mappedPages,
      staff: mappedStaff,
    });
  } catch (error: any) {
    console.error('Admin search error:', error);
    return NextResponse.json({ error: error.message || 'Search failed' }, { status: 500 });
  }
}
