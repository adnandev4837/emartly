import prisma from '@/lib/database/prisma';

export interface CreateZoneInput {
  name: string;
  isActive?: boolean;
  locations: Array<{
    countryCode: string;
    countryName: string;
    regionCode?: string;
  }>;
}

export interface CreateMethodInput {
  zoneId: string;
  name: string;
  type: string; // FLAT_RATE, FREE_SHIPPING, PRICE_BASED, WEIGHT_BASED, LOCAL_PICKUP
  description?: string;
  deliveryEstimate?: string;
  price: number;
  minOrderValue?: number | null;
  maxOrderValue?: number | null;
  sortOrder?: number;
  isActive?: boolean;
  settingsJson?: string;
}

export const shippingService = {
  // Fetch all zones with locations and methods for a store
  async getAllZones(storeId: string) {
    return prisma.shippingZone.findMany({
      where: { storeId },
      include: {
        locations: true,
        methods: {
          orderBy: { sortOrder: 'asc' },
          include: {
            rates: true,
            conditions: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  },

  async getZoneById(storeId: string, id: string) {
    return prisma.shippingZone.findFirst({
      where: { id, storeId },
      include: {
        locations: true,
        methods: {
          orderBy: { sortOrder: 'asc' },
          include: {
            rates: true,
            conditions: true,
          },
        },
      },
    });
  },

  async createZone(storeId: string, data: CreateZoneInput) {
    const requestedCodes = data.locations
      .map((loc) => loc.countryCode.toUpperCase())
      .filter((c) => c !== '*');

    if (requestedCodes.length > 0) {
      const conflict = await prisma.shippingZoneLocation.findFirst({
        where: {
          countryCode: { in: requestedCodes },
          zone: { storeId },
        },
        include: { zone: true },
      });

      if (conflict) {
        throw new Error(
          `Country "${conflict.countryName}" (${conflict.countryCode}) is already assigned to zone "${conflict.zone.name}". A country can only belong to one shipping zone.`
        );
      }
    }

    return prisma.shippingZone.create({
      data: {
        storeId,
        name: data.name,
        isActive: data.isActive ?? true,
        locations: {
          create: data.locations
            .filter((loc) => loc.countryCode !== '*')
            .map((loc) => ({
              countryCode: loc.countryCode.toUpperCase(),
              countryName: loc.countryName,
              regionCode: loc.regionCode || null,
            })),
        },
      },
      include: {
        locations: true,
        methods: true,
      },
    });
  },

  async updateZone(storeId: string, id: string, data: Partial<CreateZoneInput>) {
    const existingZone = await prisma.shippingZone.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existingZone) {
      throw new Error('Shipping zone not found for this store.');
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    if (data.locations) {
      const requestedCodes = data.locations
        .map((loc) => loc.countryCode.toUpperCase())
        .filter((c) => c !== '*');

      if (requestedCodes.length > 0) {
        const conflict = await prisma.shippingZoneLocation.findFirst({
          where: {
            zoneId: { not: id },
            zone: { storeId },
            countryCode: { in: requestedCodes },
          },
          include: { zone: true },
        });

        if (conflict) {
          throw new Error(
            `Country "${conflict.countryName}" (${conflict.countryCode}) is already assigned to zone "${conflict.zone.name}". A country can only belong to one shipping zone.`
          );
        }
      }
    }

    await prisma.shippingZone.update({
      where: { id },
      data: updateData,
    });

    if (data.locations) {
      await prisma.shippingZoneLocation.deleteMany({
        where: { zoneId: id },
      });
      await prisma.shippingZoneLocation.createMany({
        data: data.locations
          .filter((loc) => loc.countryCode !== '*')
          .map((loc) => ({
            zoneId: id,
            countryCode: loc.countryCode.toUpperCase(),
            countryName: loc.countryName,
            regionCode: loc.regionCode || null,
          })),
      });
    }

    return this.getZoneById(storeId, id);
  },

  async deleteZone(storeId: string, id: string) {
    const existingZone = await prisma.shippingZone.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existingZone) {
      throw new Error('Shipping zone not found for this store.');
    }

    return prisma.shippingZone.delete({
      where: { id },
    });
  },

  // Methods
  async createMethod(storeId: string, data: CreateMethodInput) {
    const zone = await prisma.shippingZone.findFirst({
      where: { id: data.zoneId, storeId },
      select: { id: true },
    });
    if (!zone) {
      throw new Error('Shipping zone not found for this store.');
    }

    const count = await prisma.shippingMethod.count({
      where: { zoneId: data.zoneId },
    });

    const parsedMinOrder =
      data.minOrderValue !== null &&
      data.minOrderValue !== undefined &&
      String(data.minOrderValue).trim() !== '' &&
      !isNaN(Number(data.minOrderValue))
        ? Number(data.minOrderValue)
        : null;

    const parsedMaxOrder =
      data.maxOrderValue !== null &&
      data.maxOrderValue !== undefined &&
      String(data.maxOrderValue).trim() !== '' &&
      !isNaN(Number(data.maxOrderValue))
        ? Number(data.maxOrderValue)
        : null;

    return prisma.shippingMethod.create({
      data: {
        zoneId: data.zoneId,
        name: data.name,
        type: data.type || 'FLAT_RATE',
        description: data.description,
        deliveryEstimate: data.deliveryEstimate,
        price: Number(data.price),
        minOrderValue: parsedMinOrder,
        maxOrderValue: parsedMaxOrder,
        sortOrder: data.sortOrder ?? count + 1,
        isActive: data.isActive ?? true,
        settingsJson: data.settingsJson,
      },
    });
  },

  async updateMethod(storeId: string, id: string, data: Partial<CreateMethodInput>) {
    const existingMethod = await prisma.shippingMethod.findFirst({
      where: { id, zone: { storeId } },
      select: { id: true },
    });
    if (!existingMethod) {
      throw new Error('Shipping method not found for this store.');
    }

    const updateData: any = { ...data };
    delete updateData.zoneId;
    if (data.price !== undefined) updateData.price = Number(data.price);
    if ('minOrderValue' in data) {
      updateData.minOrderValue =
        data.minOrderValue !== null &&
        data.minOrderValue !== undefined &&
        String(data.minOrderValue).trim() !== '' &&
        !isNaN(Number(data.minOrderValue))
          ? Number(data.minOrderValue)
          : null;
    }
    if ('maxOrderValue' in data) {
      updateData.maxOrderValue =
        data.maxOrderValue !== null &&
        data.maxOrderValue !== undefined &&
        String(data.maxOrderValue).trim() !== '' &&
        !isNaN(Number(data.maxOrderValue))
          ? Number(data.maxOrderValue)
          : null;
    }

    return prisma.shippingMethod.update({
      where: { id },
      data: updateData,
    });
  },

  async deleteMethod(storeId: string, id: string) {
    const existingMethod = await prisma.shippingMethod.findFirst({
      where: { id, zone: { storeId } },
      select: { id: true },
    });
    if (!existingMethod) {
      throw new Error('Shipping method not found for this store.');
    }

    return prisma.shippingMethod.delete({
      where: { id },
    });
  },

  // Customer Checkout Calculation: Determine eligible shipping methods
  async getEligibleShippingMethods(
    storeId: string,
    params: {
      countryCode: string;
      subtotal: number;
      weightKg?: number;
    }
  ) {
    const code = (params.countryCode || 'US').toUpperCase();
    const subtotal = Number(params.subtotal) || 0;

    const explicitZone = await prisma.shippingZone.findFirst({
      where: {
        storeId,
        locations: {
          some: { countryCode: code },
        },
      },
      include: {
        methods: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!explicitZone || !explicitZone.isActive || !explicitZone.methods || explicitZone.methods.length === 0) {
      return [];
    }

    const matchedZone = explicitZone;

    const storeSettings = await prisma.storeSettings.findUnique({ where: { storeId } });
    const freeShippingThreshold = storeSettings?.freeShippingThreshold ? Number(storeSettings.freeShippingThreshold) : null;

    const eligible = matchedZone.methods
      .filter((method: any) => {
        const methodMin =
          method.minOrderValue !== null &&
          method.minOrderValue !== undefined &&
          !isNaN(Number(method.minOrderValue))
            ? Number(method.minOrderValue)
            : null;

        const methodMax =
          method.maxOrderValue !== null &&
          method.maxOrderValue !== undefined &&
          !isNaN(Number(method.maxOrderValue))
            ? Number(method.maxOrderValue)
            : null;

        if (methodMin !== null) {
          if (subtotal < methodMin) {
            return false;
          }
        } else if (method.type === 'FREE_SHIPPING') {
          if (
            freeShippingThreshold !== null &&
            !isNaN(freeShippingThreshold) &&
            freeShippingThreshold > 0
          ) {
            if (subtotal < freeShippingThreshold) {
              return false;
            }
          }
        }

        if (methodMax !== null) {
          if (subtotal > methodMax) {
            return false;
          }
        }

        return true;
      })
      .map((method: any) => {
        const isFree = Boolean(
          method.type === 'FREE_SHIPPING' ||
          Number(method.price) === 0
        );

        const effectivePrice = isFree ? 0.0 : Number(method.price);

        return {
          id: method.id,
          name: method.name,
          type: method.type,
          description: method.description,
          deliveryEstimate: method.deliveryEstimate || '3–5 business days',
          price: effectivePrice,
          originalPrice: Number(method.price),
          isFree,
          minOrderValue:
            method.minOrderValue !== null && method.minOrderValue !== undefined
              ? Number(method.minOrderValue)
              : null,
          maxOrderValue:
            method.maxOrderValue !== null && method.maxOrderValue !== undefined
              ? Number(method.maxOrderValue)
              : null,
        };
      });

    return eligible;
  },

  // Return all unique countries configured across active shipping zones for a store
  async getActiveShippingCountries(storeId: string) {
    const activeZones = await prisma.shippingZone.findMany({
      where: { storeId, isActive: true },
      include: {
        locations: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const countryMap = new Map<string, string>();
    for (const zone of activeZones) {
      for (const loc of zone.locations) {
        if (loc.countryCode && loc.countryCode !== '*') {
          countryMap.set(loc.countryCode.toUpperCase(), loc.countryName);
        }
      }
    }

    return Array.from(countryMap.entries())
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
};
