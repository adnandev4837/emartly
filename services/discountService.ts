import prisma from '@/lib/database/prisma';
import { DiscountCategory, DiscountMethod, DiscountStatus, DiscountValueType } from '@/types/discount';

export interface DiscountTargetInput {
  targetType: string;
  targetId: string;
}

export interface DiscountConditionInput {
  conditionType: string;
  operator?: string;
  value: string;
  groupId?: string;
  logicalOperator?: string;
}

export interface CreateFullDiscountInput {
  title: string;
  description?: string;
  category: DiscountCategory;
  method: DiscountMethod;
  status?: DiscountStatus;
  code?: string | null;
  valueType: DiscountValueType;
  value: number;
  maximumDiscountAmount?: number | null;
  minimumPurchaseAmount?: number | null;
  minimumQuantity?: number | null;
  minimumRequirementType?: 'NONE' | 'AMOUNT' | 'QUANTITY' | 'ELIGIBLE_QUANTITY';
  minimumRequirementValue?: number;
  appliesTo?: 'ALL' | 'PRODUCTS' | 'COLLECTIONS' | 'CATEGORIES' | 'TAGS';
  targetIdsJson?: string | null;
  startsAt?: Date | string;
  endsAt?: Date | string | null;
  usageLimit?: number | null;
  oncePerCustomer?: boolean;
  perCustomerLimit?: number | null;
  customerEligibility?: string;
  combinesWithProductDiscounts?: boolean;
  combinesWithOrderDiscounts?: boolean;
  combinesWithShippingDiscounts?: boolean;
  configurationJson?: string | null;
  isActive?: boolean;
  targets?: DiscountTargetInput[];
  conditions?: DiscountConditionInput[];
}

export const discountService = {
  /**
   * Get all discounts with optional filters, search, and sorting
   */
  async getAll(
    storeId: string,
    params?: {
      status?: string;
      category?: string;
      method?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ) {
    const where: any = { storeId };
    const now = new Date();

    if (params?.status) {
      if (params.status === 'ACTIVE') {
        where.isActive = true;
        where.status = 'ACTIVE';
        where.startsAt = { lte: now };
        where.OR = [{ endsAt: null }, { endsAt: { gte: now } }];
      } else if (params.status === 'SCHEDULED') {
        where.isActive = true;
        where.startsAt = { gt: now };
      } else if (params.status === 'EXPIRED') {
        where.endsAt = { lt: now };
      } else if (params.status === 'DISABLED') {
        where.OR = [{ isActive: false }, { status: 'DISABLED' }];
      }
    }

    if (params?.category && params.category !== 'ALL') {
      where.category = params.category;
    }

    if (params?.method && params.method !== 'ALL') {
      where.method = params.method;
    }

    if (params?.search && params.search.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    let orderBy: any = { createdAt: 'desc' };
    if (params?.sortBy === 'title') {
      orderBy = { title: params.sortOrder || 'asc' };
    } else if (params?.sortBy === 'usage') {
      orderBy = { usageCount: params.sortOrder || 'desc' };
    } else if (params?.sortBy === 'startsAt') {
      orderBy = { startsAt: params.sortOrder || 'desc' };
    } else if (params?.sortBy === 'value') {
      orderBy = { value: params.sortOrder || 'desc' };
    }

    const discounts = await prisma.discount.findMany({
      where,
      orderBy,
      include: {
        targets: true,
        conditions: true,
        _count: {
          select: { usages: true },
        },
      },
    });

    // Derive real-time effective status
    return discounts.map((d) => {
      let computedStatus = d.status;
      if (!d.isActive || d.status === 'DISABLED') {
        computedStatus = 'DISABLED';
      } else if (d.startsAt && new Date(d.startsAt) > now) {
        computedStatus = 'SCHEDULED';
      } else if (d.endsAt && new Date(d.endsAt) < now) {
        computedStatus = 'EXPIRED';
      } else {
        computedStatus = 'ACTIVE';
      }

      return {
        ...d,
        computedStatus,
      };
    });
  },

  /**
   * Get discount by ID with detailed targets, conditions, and usage stats
   */
  async getById(storeId: string, id: string) {
    const discount = await prisma.discount.findFirst({
      where: { id, storeId },
      include: {
        targets: true,
        conditions: true,
        usages: {
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                totalPrice: true,
                createdAt: true,
                status: true,
                financialStatus: true,
              },
            },
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!discount) return null;

    // Calculate total discount savings generated by this discount
    const usagesTotal = await prisma.discountUsage.aggregate({
      where: { discountId: id },
      _sum: { discountAmount: true },
    });

    const totalSaved = usagesTotal._sum.discountAmount || 0;

    const now = new Date();
    let computedStatus = discount.status;
    if (!discount.isActive || discount.status === 'DISABLED') {
      computedStatus = 'DISABLED';
    } else if (discount.startsAt && new Date(discount.startsAt) > now) {
      computedStatus = 'SCHEDULED';
    } else if (discount.endsAt && new Date(discount.endsAt) < now) {
      computedStatus = 'EXPIRED';
    } else {
      computedStatus = 'ACTIVE';
    }

    return {
      ...discount,
      computedStatus,
      totalSaved,
    };
  },

  /**
   * Create discount with targets and conditions
   */
  async create(storeId: string, data: CreateFullDiscountInput) {
    const cleanCode = data.code ? data.code.trim().toUpperCase() : null;

    if (data.method === 'CODE' && !cleanCode) {
      throw new Error('A discount code is required for code-based discounts.');
    }

    // Check code uniqueness within the store
    if (cleanCode) {
      const existing = await prisma.discount.findUnique({
        where: {
          storeId_code: {
            storeId,
            code: cleanCode,
          },
        },
      });
      if (existing) {
        throw new Error(`Discount code "${cleanCode}" is already in use.`);
      }
    }

    const minAmount = data.minimumPurchaseAmount !== undefined
      ? (data.minimumPurchaseAmount ? Number(data.minimumPurchaseAmount) : null)
      : (data.minimumRequirementValue ? Number(data.minimumRequirementValue) : null);

    return prisma.$transaction(async (tx) => {
      const discount = await tx.discount.create({
        data: {
          storeId,
          title: data.title,
          description: data.description || null,
          category: data.category,
          method: data.method,
          status: data.status || 'ACTIVE',
          code: cleanCode,
          valueType: data.valueType,
          value: Number(data.value || 0),
          maximumDiscountAmount: data.maximumDiscountAmount ? Number(data.maximumDiscountAmount) : null,
          minimumPurchaseAmount: minAmount,
          minimumQuantity: data.minimumQuantity ? Number(data.minimumQuantity) : null,
          minimumRequirementType: data.minimumRequirementType || 'NONE',
          minimumRequirementValue: Number(data.minimumRequirementValue || 0),
          appliesTo: data.appliesTo || 'ALL',
          targetIdsJson: data.targetIdsJson || null,
          startsAt: data.startsAt ? new Date(data.startsAt) : new Date(),
          endsAt: data.endsAt ? new Date(data.endsAt) : null,
          usageLimit: data.usageLimit ? Number(data.usageLimit) : null,
          oncePerCustomer: Boolean(data.oncePerCustomer),
          perCustomerLimit: data.perCustomerLimit ? Number(data.perCustomerLimit) : 1,
          customerEligibility: data.customerEligibility || 'ALL',
          combinesWithProductDiscounts: Boolean(data.combinesWithProductDiscounts),
          combinesWithOrderDiscounts: Boolean(data.combinesWithOrderDiscounts),
          combinesWithShippingDiscounts: Boolean(data.combinesWithShippingDiscounts),
          configurationJson: data.configurationJson || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
          type: data.valueType || 'PERCENTAGE', // backward compatibility
          targets: data.targets && data.targets.length > 0
            ? {
                create: data.targets.map((t) => ({
                  targetType: t.targetType,
                  targetId: t.targetId,
                })),
              }
            : undefined,
          conditions: data.conditions && data.conditions.length > 0
            ? {
                create: data.conditions.map((c) => ({
                  conditionType: c.conditionType,
                  operator: c.operator || 'EQUALS',
                  value: c.value,
                  groupId: c.groupId || null,
                  logicalOperator: c.logicalOperator || 'AND',
                })),
              }
            : undefined,
        },
        include: {
          targets: true,
          conditions: true,
        },
      });

      return discount;
    });
  },

  /**
   * Update discount with targets and conditions
   */
  async update(storeId: string, id: string, data: Partial<CreateFullDiscountInput>) {
    const existing = await prisma.discount.findFirst({
      where: { id, storeId },
      include: { targets: true, conditions: true },
    });
    if (!existing) throw new Error('Discount not found');

    const cleanCode = data.code !== undefined
      ? (data.code ? data.code.trim().toUpperCase() : null)
      : existing.code;

    if (cleanCode && cleanCode !== existing.code) {
      const duplicate = await prisma.discount.findUnique({
        where: {
          storeId_code: {
            storeId,
            code: cleanCode,
          },
        },
      });
      if (duplicate && duplicate.id !== id) {
        throw new Error(`Discount code "${cleanCode}" is already in use.`);
      }
    }

    return prisma.$transaction(async (tx) => {
      // Re-create targets if provided
      if (data.targets !== undefined) {
        await tx.discountTarget.deleteMany({ where: { discountId: id } });
        if (data.targets.length > 0) {
          await tx.discountTarget.createMany({
            data: data.targets.map((t) => ({
              discountId: id,
              targetType: t.targetType,
              targetId: t.targetId,
            })),
          });
        }
      }

      // Re-create conditions if provided
      if (data.conditions !== undefined) {
        await tx.discountCondition.deleteMany({ where: { discountId: id } });
        if (data.conditions.length > 0) {
          await tx.discountCondition.createMany({
            data: data.conditions.map((c) => ({
              discountId: id,
              conditionType: c.conditionType,
              operator: c.operator || 'EQUALS',
              value: c.value,
              groupId: c.groupId || null,
              logicalOperator: c.logicalOperator || 'AND',
            })),
          });
        }
      }

      const updateData: any = {};
      if (data.title !== undefined) updateData.title = data.title;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.category !== undefined) updateData.category = data.category;
      if (data.method !== undefined) updateData.method = data.method;
      if (data.status !== undefined) updateData.status = data.status;
      if (data.code !== undefined) updateData.code = cleanCode;
      if (data.valueType !== undefined) {
        updateData.valueType = data.valueType;
        updateData.type = data.valueType;
      }
      if (data.value !== undefined) updateData.value = Number(data.value);
      if (data.maximumDiscountAmount !== undefined)
        updateData.maximumDiscountAmount = data.maximumDiscountAmount ? Number(data.maximumDiscountAmount) : null;
      if (data.minimumPurchaseAmount !== undefined)
        updateData.minimumPurchaseAmount = data.minimumPurchaseAmount ? Number(data.minimumPurchaseAmount) : null;
      if (data.minimumQuantity !== undefined)
        updateData.minimumQuantity = data.minimumQuantity ? Number(data.minimumQuantity) : null;
      if (data.minimumRequirementType !== undefined)
        updateData.minimumRequirementType = data.minimumRequirementType;
      if (data.minimumRequirementValue !== undefined)
        updateData.minimumRequirementValue = Number(data.minimumRequirementValue);
      if (data.appliesTo !== undefined) updateData.appliesTo = data.appliesTo;
      if (data.targetIdsJson !== undefined) updateData.targetIdsJson = data.targetIdsJson;
      if (data.startsAt !== undefined) updateData.startsAt = new Date(data.startsAt);
      if (data.endsAt !== undefined) updateData.endsAt = data.endsAt ? new Date(data.endsAt) : null;
      if (data.usageLimit !== undefined)
        updateData.usageLimit = data.usageLimit ? Number(data.usageLimit) : null;
      if (data.oncePerCustomer !== undefined) updateData.oncePerCustomer = Boolean(data.oncePerCustomer);
      if (data.perCustomerLimit !== undefined)
        updateData.perCustomerLimit = data.perCustomerLimit ? Number(data.perCustomerLimit) : 1;
      if (data.customerEligibility !== undefined) updateData.customerEligibility = data.customerEligibility;
      if (data.combinesWithProductDiscounts !== undefined)
        updateData.combinesWithProductDiscounts = Boolean(data.combinesWithProductDiscounts);
      if (data.combinesWithOrderDiscounts !== undefined)
        updateData.combinesWithOrderDiscounts = Boolean(data.combinesWithOrderDiscounts);
      if (data.combinesWithShippingDiscounts !== undefined)
        updateData.combinesWithShippingDiscounts = Boolean(data.combinesWithShippingDiscounts);
      if (data.configurationJson !== undefined) updateData.configurationJson = data.configurationJson;
      if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);

      const updated = await tx.discount.update({
        where: { id },
        data: updateData,
        include: {
          targets: true,
          conditions: true,
        },
      });

      return updated;
    });
  },

  /**
   * Duplicate discount
   */
  async duplicate(storeId: string, id: string) {
    const original = await prisma.discount.findFirst({
      where: { id, storeId },
      include: { targets: true, conditions: true },
    });
    if (!original) throw new Error('Discount not found');

    let newCode: string | null = null;
    if (original.code) {
      newCode = `${original.code}_COPY_${Date.now().toString().slice(-4)}`;
    }

    const duplicated = await this.create(storeId, {
      title: `${original.title} (Copy)`,
      description: original.description || undefined,
      category: original.category as DiscountCategory,
      method: original.method as DiscountMethod,
      status: 'ACTIVE',
      code: newCode,
      valueType: original.valueType as DiscountValueType,
      value: original.value,
      maximumDiscountAmount: original.maximumDiscountAmount,
      minimumPurchaseAmount: original.minimumPurchaseAmount,
      minimumQuantity: original.minimumQuantity,
      minimumRequirementType: original.minimumRequirementType as any,
      minimumRequirementValue: original.minimumRequirementValue,
      appliesTo: original.appliesTo as any,
      targetIdsJson: original.targetIdsJson,
      startsAt: new Date(),
      endsAt: original.endsAt,
      usageLimit: original.usageLimit,
      oncePerCustomer: original.oncePerCustomer,
      perCustomerLimit: original.perCustomerLimit,
      customerEligibility: original.customerEligibility,
      combinesWithProductDiscounts: original.combinesWithProductDiscounts,
      combinesWithOrderDiscounts: original.combinesWithOrderDiscounts,
      combinesWithShippingDiscounts: original.combinesWithShippingDiscounts,
      configurationJson: original.configurationJson,
      isActive: true,
      targets: original.targets.map((t) => ({
        targetType: t.targetType,
        targetId: t.targetId,
      })),
      conditions: original.conditions.map((c) => ({
        conditionType: c.conditionType,
        operator: c.operator,
        value: c.value,
        groupId: c.groupId || undefined,
        logicalOperator: c.logicalOperator,
      })),
    });

    return duplicated;
  },

  /**
   * Toggle status / active state
   */
  async toggleActive(storeId: string, id: string) {
    const existing = await prisma.discount.findFirst({ where: { id, storeId } });
    if (!existing) throw new Error('Discount not found');

    const newActive = !existing.isActive;
    return prisma.discount.update({
      where: { id },
      data: {
        isActive: newActive,
        status: newActive ? 'ACTIVE' : 'DISABLED',
      },
    });
  },

  /**
   * Delete discount
   */
  async delete(storeId: string, id: string) {
    const existing = await prisma.discount.findFirst({ where: { id, storeId }, select: { id: true } });
    if (!existing) throw new Error('Discount not found');

    return prisma.discount.delete({
      where: { id },
    });
  },
};
