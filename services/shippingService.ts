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
  // Fetch all zones with locations and methods
  async getAllZones() {
    return prisma.shippingZone.findMany({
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

  async getZoneById(id: string) {
    return prisma.shippingZone.findUnique({
      where: { id },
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

  async createZone(data: CreateZoneInput) {
    // Validate that no requested country is already assigned to an existing shipping zone
    const requestedCodes = data.locations
      .map((loc) => loc.countryCode.toUpperCase())
      .filter((c) => c !== '*');

    if (requestedCodes.length > 0) {
      const conflict = await prisma.shippingZoneLocation.findFirst({
        where: {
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

    return prisma.shippingZone.create({
      data: {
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

  async updateZone(id: string, data: Partial<CreateZoneInput>) {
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

    const zone = await prisma.shippingZone.update({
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

    return this.getZoneById(id);
  },

  async deleteZone(id: string) {
    return prisma.shippingZone.delete({
      where: { id },
    });
  },

  // Methods
  async createMethod(data: CreateMethodInput) {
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

  async updateMethod(id: string, data: Partial<CreateMethodInput>) {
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

  async deleteMethod(id: string) {
    return prisma.shippingMethod.delete({
      where: { id },
    });
  },

  // Customer Checkout Calculation: Determine eligible shipping methods
  async getEligibleShippingMethods(params: {
    countryCode: string;
    subtotal: number;
    weightKg?: number;
  }) {
    const code = (params.countryCode || 'US').toUpperCase();
    const subtotal = Number(params.subtotal) || 0;

    // 1. Look for an explicit zone configured for this exact country (no wildcard / rest of world)
    const explicitZone = await prisma.shippingZone.findFirst({
      where: {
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

    // Only countries explicitly included in an active zone are eligible
    if (!explicitZone || !explicitZone.isActive || !explicitZone.methods || explicitZone.methods.length === 0) {
      return [];
    }

    const matchedZone = explicitZone;

    // Fetch store-wide automated free shipping threshold if configured
    const storeSettings = await prisma.storeSettings.findFirst();
    const freeShippingThreshold = storeSettings?.freeShippingThreshold ? Number(storeSettings.freeShippingThreshold) : null;

    // 3. Filter and compute eligible methods based on subtotal & conditions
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

        // 1. Check method-level minimum order subtotal requirement
        if (methodMin !== null) {
          if (subtotal < methodMin) {
            return false;
          }
        } else if (method.type === 'FREE_SHIPPING') {
          // If no specific minOrderValue is configured on this FREE_SHIPPING method,
          // check if store has a store-wide freeShippingThreshold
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

        // 2. Check method-level maximum order subtotal limit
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

  // Return all unique countries configured across active shipping zones
  async getActiveShippingCountries() {
    const activeZones = await prisma.shippingZone.findMany({
      where: { isActive: true },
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
