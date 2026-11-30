import prisma from '@/lib/database/prisma';

export const CustomerAnalyticsService = {
  /**
   * Calculate comprehensive, real-time customer analytics from database records.
   */
  async getAnalyticsSummary() {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalCustomers,
      newCustomers30Days,
      customersWithOrders,
      returningCustomers,
      subscribedEmailCount,
      allCustomers,
      topCustomers,
      addresses,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.customer.count({ where: { ordersCount: { gt: 0 } } }),
      prisma.customer.count({ where: { ordersCount: { gte: 2 } } }),
      prisma.customer.count({ where: { emailMarketingConsent: 'SUBSCRIBED' } }),
      prisma.customer.aggregate({
        _sum: { totalSpent: true },
        _avg: { totalSpent: true, averageOrderValue: true },
      }),
      prisma.customer.findMany({
        orderBy: { totalSpent: 'desc' },
        take: 5,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          ordersCount: true,
          totalSpent: true,
        },
      }),
      prisma.customerAddress.groupBy({
        by: ['country'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 6,
      }),
    ]);

    const totalRevenue = allCustomers._sum.totalSpent || 0;
    const avgLifetimeValue = totalCustomers > 0 ? totalRevenue / totalCustomers : 0;
    const repeatPurchaseRate =
      customersWithOrders > 0
        ? Math.round((returningCustomers / customersWithOrders) * 100)
        : 0;
    const emailSubscriberRate =
      totalCustomers > 0 ? Math.round((subscribedEmailCount / totalCustomers) * 100) : 0;

    const customersWithNoOrders = totalCustomers - customersWithOrders;

    return {
      totalCustomers,
      newCustomers30Days,
      returningCustomers,
      customersWithOrders,
      customersWithNoOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      averageCustomerLifetimeValue: Math.round(avgLifetimeValue * 100) / 100,
      averageOrderValue: Math.round((allCustomers._avg.averageOrderValue || 0) * 100) / 100,
      repeatPurchaseRate,
      emailSubscriberRate,
      topCustomers,
      customersByCountry: addresses.map((a) => ({
        country: a.country || 'Unknown',
        count: a._count.id,
      })),
    };
  },
};
export default CustomerAnalyticsService;
