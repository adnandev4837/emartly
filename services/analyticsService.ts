import prisma from '@/lib/database/prisma';

export const analyticsService = {
  async getDashboardMetrics(storeId: string, period: string = '30d') {
    const now = new Date();
    let startDate: Date | undefined;

    if (period === '7d') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === '30d') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (period === '90d') {
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (period === '12m') {
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    } // 'all' means startDate is undefined

    const orderWhere: any = {
      storeId,
      financialStatus: { in: ['PAID', 'AUTHORIZED'] },
    };
    if (startDate) {
      orderWhere.createdAt = { gte: startDate };
    }

    const [orders, customers, products, lowStockVariants] = await Promise.all([
      prisma.order.findMany({
        where: orderWhere,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customer.count({ where: { storeId } }),
      prisma.product.count({ where: { storeId, status: 'ACTIVE' } }),
      prisma.productVariant.findMany({
        where: {
          product: { storeId },
          trackInventory: true,
          inventoryQuantity: { lte: 10 },
        },
        include: {
          product: true,
        },
        take: 5,
      }),
    ]);

    const totalSales = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    const totalOrders = orders.length;
    const aov = totalOrders > 0 ? totalSales / totalOrders : 0;

    // Aggregate sales for chart
    const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
    const salesByDayMap = new Map<string, number>();

    const chartDays = Math.min(days, 30);
    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      salesByDayMap.set(key, 0);
    }

    orders.forEach((o) => {
      const orderDate = new Date(o.createdAt);
      const key = orderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (salesByDayMap.has(key)) {
        salesByDayMap.set(key, (salesByDayMap.get(key) || 0) + o.totalPrice);
      }
    });

    const salesChartData = Array.from(salesByDayMap.entries()).map(([date, sales]) => ({
      date,
      sales: Number(sales.toFixed(2)),
    }));

    // Recent orders
    const recentOrders = await prisma.order.findMany({
      where: orderWhere,
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: true,
        items: true,
      },
    });

    // Top selling products by order items
    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
          storeId,
          ...(startDate ? { createdAt: { gte: startDate } } : {}),
        },
      },
      take: 100,
    });
    const productSalesMap = new Map<string, { title: string; count: number; total: number; image?: string | null }>();
    orderItems.forEach((item) => {
      const current = productSalesMap.get(item.title) || {
        title: item.title,
        count: 0,
        total: 0,
        image: item.image,
      };
      current.count += item.quantity;
      current.total += item.total;
      productSalesMap.set(item.title, current);
    });

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return {
      totalSales: Number(totalSales.toFixed(2)),
      totalOrders,
      totalCustomers: customers,
      averageOrderValue: Number(aov.toFixed(2)),
      salesChartData,
      recentOrders,
      topProducts,
      lowStockVariants,
    };
  },
};
