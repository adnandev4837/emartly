import prisma from '@/lib/database/prisma';

export interface CreatePaymentMethodInput {
  name: string;
  type: string; // CARD, PAYPAL, COD, BANK_TRANSFER, MANUAL
  provider: string; // STRIPE, PAYPAL, COD, BANK_TRANSFER, CUSTOM
  description?: string;
  instructions?: string;
  extraFee?: number;
  minOrderAmount?: number | null;
  maxOrderAmount?: number | null;
  eligibleCountries?: string | null; // e.g. "PK,US"
  credentialsJson?: string;
  settingsJson?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export const paymentService = {
  async getAllMethods(storeId: string) {
    return prisma.paymentMethodConfig.findMany({
      where: { storeId },
      include: {
        conditions: true,
      },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async getById(storeId: string, id: string) {
    return prisma.paymentMethodConfig.findFirst({
      where: { id, storeId },
      include: {
        conditions: true,
      },
    });
  },

  async createMethod(storeId: string, data: CreatePaymentMethodInput) {
    const count = await prisma.paymentMethodConfig.count({ where: { storeId } });
    return prisma.paymentMethodConfig.create({
      data: {
        storeId,
        name: data.name,
        type: data.type,
        provider: data.provider || data.type,
        description: data.description,
        instructions: data.instructions,
        extraFee: Number(data.extraFee || 0),
        minOrderAmount: data.minOrderAmount ? Number(data.minOrderAmount) : null,
        maxOrderAmount: data.maxOrderAmount ? Number(data.maxOrderAmount) : null,
        eligibleCountries: data.eligibleCountries || null,
        credentialsJson: data.credentialsJson,
        settingsJson: data.settingsJson,
        sortOrder: data.sortOrder ?? count + 1,
        isActive: data.isActive ?? true,
      },
    });
  },

  async updateMethod(storeId: string, id: string, data: Partial<CreatePaymentMethodInput>) {
    const existing = await prisma.paymentMethodConfig.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) {
      throw new Error('Payment method not found for this store.');
    }

    const updateData: any = { ...data };
    delete updateData.storeId;
    if (data.extraFee !== undefined) updateData.extraFee = Number(data.extraFee);
    if (data.minOrderAmount !== undefined)
      updateData.minOrderAmount = data.minOrderAmount ? Number(data.minOrderAmount) : null;
    if (data.maxOrderAmount !== undefined)
      updateData.maxOrderAmount = data.maxOrderAmount ? Number(data.maxOrderAmount) : null;

    return prisma.paymentMethodConfig.update({
      where: { id },
      data: updateData,
    });
  },

  async deleteMethod(storeId: string, id: string) {
    const existing = await prisma.paymentMethodConfig.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) {
      throw new Error('Payment method not found for this store.');
    }

    return prisma.paymentMethodConfig.delete({
      where: { id },
    });
  },

  // Customer Checkout: Determine eligible payment methods
  async getEligiblePaymentMethods(
    storeId: string,
    params: {
      countryCode?: string;
      orderAmount: number;
      currency?: string;
    }
  ) {
    const code = (params.countryCode || 'US').toUpperCase();
    const amount = Number(params.orderAmount) || 0;

    const allActive = await prisma.paymentMethodConfig.findMany({
      where: { storeId, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const eligible = allActive.filter((method) => {
      // 1. Country restriction check
      if (method.eligibleCountries && method.eligibleCountries.trim().length > 0) {
        const allowed = method.eligibleCountries
          .split(',')
          .map((c) => c.trim().toUpperCase());
        if (!allowed.includes('*') && !allowed.includes(code)) {
          return false;
        }
      }

      // 2. Minimum order amount check
      if (method.minOrderAmount !== null && method.minOrderAmount !== undefined) {
        if (amount < method.minOrderAmount) return false;
      }

      // 3. Maximum order amount check (e.g. COD limit)
      if (method.maxOrderAmount !== null && method.maxOrderAmount !== undefined) {
        if (amount > method.maxOrderAmount) return false;
      }

      return true;
    });

    return eligible.map((m) => ({
      id: m.id,
      name: m.name,
      type: m.type,
      provider: m.provider,
      description: m.description,
      instructions: m.instructions,
      extraFee: m.extraFee,
    }));
  },
};
