import prisma from '@/lib/database/prisma';
import {
  CustomerCreateInput,
  CustomerUpdateInput,
  CustomerFilterParams,
  CustomerAddressInput,
} from '@/types/customer';

export const CustomerService = {
  /**
   * Query customers with multi-attribute filters, search, sorting, and pagination.
   */
  async getAll(storeId: string, params?: CustomerFilterParams) {
    const page = Math.max(1, Number(params?.page) || 1);
    const limit = Math.max(1, Math.min(250, Number(params?.limit) || 50));
    const skip = (page - 1) * limit;

    const where: any = { storeId };

    // 1. Search Query (name, email, phone, ID)
    if (params?.search && params.search.trim() !== '') {
      const q = params.search.trim();
      where.OR = [
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { id: { equals: q } },
        { tags: { contains: q, mode: 'insensitive' } },
      ];
    }

    // 2. Status / State Filter
    if (params?.status && params.status !== 'ALL') {
      where.state = params.status;
    }

    // 3. Orders Count Filter
    if (params?.ordersCountCategory === 'none') {
      where.ordersCount = 0;
    } else if (params?.ordersCountCategory === 'atLeastOne') {
      where.ordersCount = { gt: 0 };
    } else if (params?.ordersMin !== undefined || params?.ordersMax !== undefined) {
      const ordersRange: any = {};
      if (params.ordersMin !== undefined) ordersRange.gte = Number(params.ordersMin);
      if (params.ordersMax !== undefined) ordersRange.lte = Number(params.ordersMax);
      where.ordersCount = ordersRange;
    }

    // 4. Total Spent Range Filter
    if (params?.spentMin !== undefined || params?.spentMax !== undefined) {
      const spentRange: any = {};
      if (params.spentMin !== undefined) spentRange.gte = Number(params.spentMin);
      if (params.spentMax !== undefined) spentRange.lte = Number(params.spentMax);
      where.totalSpent = spentRange;
    }

    // 5. Marketing Consent Filter
    if (params?.emailConsent && params.emailConsent !== 'ALL') {
      where.emailMarketingConsent = params.emailConsent;
    }
    if (params?.smsConsent && params.smsConsent !== 'ALL') {
      where.smsMarketingConsent = params.smsConsent;
    }

    // 6. Tag Filter
    if (params?.tag && params.tag !== 'ALL') {
      where.tags = { contains: params.tag.trim(), mode: 'insensitive' };
    }

    // 7. Tax Exempt Filter
    if (params?.taxExempt !== undefined) {
      where.taxExempt = params.taxExempt;
    }

    // 8. Address / Location Filters
    if (params?.country || params?.city || params?.state || params?.postalCode) {
      const addrWhere: any = {};
      if (params.country && params.country !== 'ALL') {
        addrWhere.country = { contains: params.country, mode: 'insensitive' };
      }
      if (params.city) {
        addrWhere.city = { contains: params.city, mode: 'insensitive' };
      }
      if (params.state) {
        addrWhere.state = { contains: params.state, mode: 'insensitive' };
      }
      if (params.postalCode) {
        addrWhere.postalCode = { contains: params.postalCode, mode: 'insensitive' };
      }
      where.addresses = { some: addrWhere };
    }

    // 9. Date Filters
    if (params?.createdFrom || params?.createdTo) {
      const dateRange: any = {};
      if (params.createdFrom) dateRange.gte = new Date(params.createdFrom);
      if (params.createdTo) dateRange.lte = new Date(params.createdTo);
      where.createdAt = dateRange;
    }

    if (params?.lastOrderFrom || params?.lastOrderTo) {
      const dateRange: any = {};
      if (params.lastOrderFrom) dateRange.gte = new Date(params.lastOrderFrom);
      if (params.lastOrderTo) dateRange.lte = new Date(params.lastOrderTo);
      where.lastOrderDate = dateRange;
    }

    // 10. Sorting
    let orderBy: any = { createdAt: 'desc' };
    switch (params?.sortBy) {
      case 'created_asc':
        orderBy = { createdAt: 'asc' };
        break;
      case 'spent_desc':
        orderBy = { totalSpent: 'desc' };
        break;
      case 'spent_asc':
        orderBy = { totalSpent: 'asc' };
        break;
      case 'orders_desc':
        orderBy = { ordersCount: 'desc' };
        break;
      case 'orders_asc':
        orderBy = { ordersCount: 'asc' };
        break;
      case 'name_asc':
        orderBy = { firstName: 'asc' };
        break;
      case 'name_desc':
        orderBy = { firstName: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          addresses: {
            orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'asc' }],
          },
          orders: {
            select: { id: true, orderNumber: true, createdAt: true, totalPrice: true },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    // Format display attributes
    const formatted = customers.map((c) => {
      const defaultAddr = c.addresses.find((a) => a.isDefaultShipping) || c.addresses[0];
      const location = defaultAddr
        ? [defaultAddr.city, defaultAddr.state, defaultAddr.country].filter(Boolean).join(', ')
        : '—';

      return {
        ...c,
        location,
        defaultAddress: defaultAddr || null,
        latestOrder: c.orders[0] || null,
      };
    });

    return {
      customers: formatted,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  /**
   * Get single customer with full relations: addresses, order history, activity timeline, notes, marketing consents.
   */
  async getById(storeId: string, id: string) {
    const customer = await prisma.customer.findFirst({
      where: { id, storeId },
      include: {
        addresses: {
          orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'asc' }],
        },
        orders: {
          include: {
            items: true,
            payments: true,
            refunds: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        customerNotes: {
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        marketingConsents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!customer) return null;

    // Authoritative calculation of statistics
    const nonCancelledOrders = customer.orders.filter((o) => o.status !== 'CANCELLED');
    const computedTotalSpent = nonCancelledOrders.reduce((sum, o) => sum + o.totalPrice, 0);
    const computedOrdersCount = nonCancelledOrders.length;
    const computedAov =
      computedOrdersCount > 0
        ? Math.round((computedTotalSpent / computedOrdersCount) * 100) / 100
        : 0;

    const firstOrder = nonCancelledOrders[nonCancelledOrders.length - 1];
    const latestOrder = nonCancelledOrders[0];

    const defaultShippingAddress =
      customer.addresses.find((a) => a.isDefaultShipping) || customer.addresses[0] || null;
    const defaultBillingAddress =
      customer.addresses.find((a) => a.isDefaultBilling) || defaultShippingAddress || null;

    return {
      ...customer,
      computedStats: {
        ordersCount: computedOrdersCount,
        totalSpent: computedTotalSpent,
        averageOrderValue: computedAov,
        firstOrderDate: firstOrder ? firstOrder.createdAt : null,
        lastOrderDate: latestOrder ? latestOrder.createdAt : null,
      },
      defaultShippingAddress,
      defaultBillingAddress,
    };
  },

  /**
   * Get customer by verified email.
   */
  async getByEmail(storeId: string, email: string) {
    return prisma.customer.findUnique({
      where: {
        storeId_email: {
          storeId,
          email: email.trim().toLowerCase(),
        },
      },
      include: {
        addresses: true,
      },
    });
  },

  /**
   * Create a new customer with addresses, tags, marketing preferences, notes, and activity logging.
   */
  async create(storeId: string, data: CustomerCreateInput, actorName: string = 'Admin') {
    const normalizedEmail = data.email.trim().toLowerCase();

    // 1. Verify email uniqueness within the store
    const existing = await prisma.customer.findUnique({
      where: {
        storeId_email: {
          storeId,
          email: normalizedEmail,
        },
      },
    });
    if (existing) {
      throw new Error(`A customer with the email "${normalizedEmail}" already exists.`);
    }

    // 2. Format tags
    let formattedTags: string | null = null;
    if (data.tags) {
      if (Array.isArray(data.tags)) {
        formattedTags = data.tags.map((t) => t.trim()).filter(Boolean).join(', ');
      } else {
        formattedTags = data.tags.trim();
      }
    }

    return prisma.$transaction(async (tx) => {
      // Create Customer
      const customer = await tx.customer.create({
        data: {
          storeId,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          email: normalizedEmail,
          phone: data.phone?.trim() || null,
          tags: formattedTags,
          notes: data.notes?.trim() || null,
          taxExempt: data.taxExempt ?? false,
          taxExemptions: data.taxExemptions?.trim() || null,
          emailMarketingConsent: data.emailMarketingConsent || 'NOT_SUBSCRIBED',
          emailConsentUpdatedAt:
            data.emailMarketingConsent === 'SUBSCRIBED' ? new Date() : null,
          emailConsentSource: data.emailConsentSource || 'ADMIN',
          smsMarketingConsent: data.smsMarketingConsent || 'NOT_SUBSCRIBED',
          smsConsentUpdatedAt:
            data.smsMarketingConsent === 'SUBSCRIBED' ? new Date() : null,
          locale: data.locale || 'en',
          currency: data.currency || 'USD',
          state: data.state || 'ENABLED',
        },
      });

      // Save Initial Addresses
      if (data.addresses && data.addresses.length > 0) {
        for (let i = 0; i < data.addresses.length; i++) {
          const addr = data.addresses[i];
          await tx.customerAddress.create({
            data: {
              customerId: customer.id,
              firstName: addr.firstName.trim(),
              lastName: addr.lastName.trim(),
              company: addr.company?.trim() || null,
              address1: addr.address1.trim(),
              address2: addr.address2?.trim() || null,
              city: addr.city.trim(),
              state: addr.state.trim(),
              postalCode: addr.postalCode.trim(),
              country: addr.country?.trim() || 'United States',
              phone: addr.phone?.trim() || null,
              isDefaultShipping: addr.isDefaultShipping ?? i === 0,
              isDefaultBilling: addr.isDefaultBilling ?? i === 0,
            },
          });
        }
      }

      // Record Marketing Consent History
      if (data.emailMarketingConsent) {
        await tx.customerMarketingConsent.create({
          data: {
            customerId: customer.id,
            channel: 'EMAIL',
            state: data.emailMarketingConsent,
            source: data.emailConsentSource || 'ADMIN',
          },
        });
      }

      // Initial Note if provided
      if (data.notes && data.notes.trim()) {
        await tx.customerNote.create({
          data: {
            customerId: customer.id,
            body: data.notes.trim(),
            authorName: actorName,
          },
        });
      }

      // Log Initial Activity
      await tx.customerActivity.create({
        data: {
          customerId: customer.id,
          action: 'CUSTOMER_CREATED',
          description: `Customer account created by ${actorName}`,
          actorName,
        },
      });

      // Link any prior guest orders with this email in this store
      const guestOrders = await tx.order.findMany({
        where: {
          storeId,
          guestEmail: normalizedEmail,
          customerId: null,
        },
      });

      if (guestOrders.length > 0) {
        await tx.order.updateMany({
          where: {
            id: { in: guestOrders.map((o) => o.id) },
          },
          data: { customerId: customer.id },
        });

        const totalSpent = guestOrders.reduce((sum, o) => sum + o.totalPrice, 0);
        await tx.customer.update({
          where: { id: customer.id },
          data: {
            ordersCount: guestOrders.length,
            totalSpent,
            averageOrderValue: Math.round((totalSpent / guestOrders.length) * 100) / 100,
            lastOrderDate: guestOrders[0]?.createdAt || new Date(),
          },
        });

        await tx.customerActivity.create({
          data: {
            customerId: customer.id,
            action: 'GUEST_ORDERS_LINKED',
            description: `Linked ${guestOrders.length} previous guest order(s) matching ${normalizedEmail}`,
            actorName: 'System',
          },
        });
      }

      return customer;
    });
  },

  /**
   * Update existing customer information.
   */
  async update(storeId: string, id: string, data: CustomerUpdateInput, actorName: string = 'Admin') {
    const existing = await prisma.customer.findFirst({
      where: { id, storeId },
      include: { addresses: true },
    });
    if (!existing) throw new Error('Customer not found.');

    const changes: string[] = [];
    const updateData: any = {};

    if (data.firstName !== undefined && data.firstName !== existing.firstName) {
      updateData.firstName = data.firstName.trim();
      changes.push(`First name changed to "${updateData.firstName}"`);
    }
    if (data.lastName !== undefined && data.lastName !== existing.lastName) {
      updateData.lastName = data.lastName.trim();
      changes.push(`Last name changed to "${updateData.lastName}"`);
    }
    if (data.email !== undefined && data.email.toLowerCase().trim() !== existing.email) {
      const newEmail = data.email.toLowerCase().trim();
      // Check uniqueness within the store
      const duplicate = await prisma.customer.findUnique({
        where: { storeId_email: { storeId, email: newEmail } },
      });
      if (duplicate && duplicate.id !== id) {
        throw new Error(`Email "${newEmail}" is already in use by another customer.`);
      }
      updateData.email = newEmail;
      changes.push(`Email changed to "${newEmail}"`);
    }
    if (data.phone !== undefined && data.phone !== existing.phone) {
      updateData.phone = data.phone ? data.phone.trim() : null;
      changes.push(`Phone updated`);
    }
    if (data.state !== undefined && data.state !== existing.state) {
      updateData.state = data.state;
      changes.push(`Status changed to ${data.state}`);
    }
    if (data.taxExempt !== undefined && data.taxExempt !== existing.taxExempt) {
      updateData.taxExempt = data.taxExempt;
      changes.push(data.taxExempt ? 'Marked as tax exempt' : 'Removed tax exempt status');
    }
    if (data.taxExemptions !== undefined) {
      updateData.taxExemptions = data.taxExemptions ? data.taxExemptions.trim() : null;
    }
    if (data.notes !== undefined && data.notes !== existing.notes) {
      updateData.notes = data.notes ? data.notes.trim() : null;
      changes.push(`Customer notes updated`);
    }
    if (data.locale !== undefined) updateData.locale = data.locale;
    if (data.currency !== undefined) updateData.currency = data.currency;

    // Handle Tags update
    if (data.tags !== undefined) {
      let formattedTags: string | null = null;
      if (Array.isArray(data.tags)) {
        formattedTags = data.tags.map((t) => t.trim()).filter(Boolean).join(', ');
      } else if (data.tags) {
        formattedTags = data.tags.trim();
      }
      if (formattedTags !== existing.tags) {
        updateData.tags = formattedTags;
        changes.push(`Tags updated to: ${formattedTags || '(none)'}`);
      }
    }

    // Handle Marketing Consent change
    let consentChanged = false;
    if (
      data.emailMarketingConsent !== undefined &&
      data.emailMarketingConsent !== existing.emailMarketingConsent
    ) {
      updateData.emailMarketingConsent = data.emailMarketingConsent;
      updateData.emailConsentUpdatedAt = new Date();
      updateData.emailConsentSource = data.emailConsentSource || 'ADMIN';
      changes.push(`Email marketing status changed to ${data.emailMarketingConsent}`);
      consentChanged = true;
    }
    if (
      data.smsMarketingConsent !== undefined &&
      data.smsMarketingConsent !== existing.smsMarketingConsent
    ) {
      updateData.smsMarketingConsent = data.smsMarketingConsent;
      updateData.smsConsentUpdatedAt = new Date();
      changes.push(`SMS marketing status changed to ${data.smsMarketingConsent}`);
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.customer.update({
        where: { id },
        data: updateData,
      });

      // Record Marketing Consent Audit
      if (consentChanged && data.emailMarketingConsent) {
        await tx.customerMarketingConsent.create({
          data: {
            customerId: id,
            channel: 'EMAIL',
            state: data.emailMarketingConsent,
            source: data.emailConsentSource || 'ADMIN',
          },
        });
      }

      // Log Activity if changes occurred
      if (changes.length > 0) {
        await tx.customerActivity.create({
          data: {
            customerId: id,
            action: 'CUSTOMER_UPDATED',
            description: changes.join('; '),
            actorName,
          },
        });
      }

      return updated;
    });
  },

  /**
   * Add internal note for customer.
   */
  async addNote(storeId: string, customerId: string, body: string, authorName: string = 'Admin') {
    if (!body || !body.trim()) throw new Error('Note body cannot be empty.');

    const customer = await prisma.customer.findFirst({ where: { id: customerId, storeId }, select: { id: true } });
    if (!customer) throw new Error('Customer not found.');

    const note = await prisma.customerNote.create({
      data: {
        customerId,
        body: body.trim(),
        authorName,
      },
    });

    await prisma.customerActivity.create({
      data: {
        customerId,
        action: 'NOTE_ADDED',
        description: `Note added by ${authorName}`,
        actorName: authorName,
      },
    });

    return note;
  },

  /**
   * Delete customer note.
   */
  async deleteNote(storeId: string, noteId: string, actorName: string = 'Admin') {
    const note = await prisma.customerNote.findFirst({
      where: { id: noteId, customer: { storeId } },
    });
    if (!note) throw new Error('Note not found.');

    await prisma.customerNote.delete({ where: { id: noteId } });

    await prisma.customerActivity.create({
      data: {
        customerId: note.customerId,
        action: 'NOTE_DELETED',
        description: `Note removed by ${actorName}`,
        actorName,
      },
    });

    return { success: true };
  },

  /**
   * GDPR / Privacy anonymization: wipes all identifying information while preserving order financials.
   */
  async anonymize(storeId: string, id: string, actorName: string = 'Admin') {
    const customer = await prisma.customer.findFirst({
      where: { id, storeId },
      include: { orders: true },
    });
    if (!customer) throw new Error('Customer not found.');

    const anonymizedEmail = `anonymized-${customer.id.slice(0, 8)}@privacy.internal`;

    return prisma.$transaction(async (tx) => {
      // Anonymize Customer
      await tx.customer.update({
        where: { id },
        data: {
          firstName: 'Anonymized',
          lastName: 'Customer',
          email: anonymizedEmail,
          phone: null,
          tags: null,
          notes: null,
          taxExempt: false,
          taxExemptions: null,
          emailMarketingConsent: 'NOT_SUBSCRIBED',
          smsMarketingConsent: 'NOT_SUBSCRIBED',
          anonymizedAt: new Date(),
          state: 'DISABLED',
        },
      });

      // Remove all saved addresses
      await tx.customerAddress.deleteMany({
        where: { customerId: id },
      });

      // Remove private notes
      await tx.customerNote.deleteMany({
        where: { customerId: id },
      });

      // Log privacy compliance event
      await tx.customerActivity.create({
        data: {
          customerId: id,
          action: 'ANONYMIZED',
          description: `Customer personal data anonymized under GDPR/Privacy compliance request by ${actorName}`,
          actorName,
        },
      });

      return { success: true, message: 'Customer personal data successfully anonymized.' };
    });
  },

  /**
   * Safe Delete: permanently deletes customer if they have no order history;
   * otherwise archives/anonymizes to protect financial & tax records.
   */
  async delete(storeId: string, id: string, actorName: string = 'Admin') {
    const customer = await prisma.customer.findFirst({
      where: { id, storeId },
      include: { orders: true },
    });
    if (!customer) throw new Error('Customer not found.');

    if (customer.orders.length > 0) {
      // Customer has orders: cannot hard delete due to accounting regulations
      await this.anonymize(storeId, id, actorName);
      return {
        success: true,
        action: 'ANONYMIZED',
        message: 'Customer has completed orders. Personal data was anonymized to preserve order and financial records.',
      };
    } else {
      // Customer has 0 orders: can safely hard delete
      await prisma.customer.delete({ where: { id } });
      return {
        success: true,
        action: 'DELETED',
        message: 'Customer profile was permanently deleted.',
      };
    }
  },

  /**
   * Recalculate and synchronize customer lifetime metrics directly from orders.
   */
  async recalculateCustomerMetrics(storeId: string, customerId: string) {
    const customer = await prisma.customer.findFirst({ where: { id: customerId, storeId }, select: { id: true } });
    if (!customer) throw new Error('Customer not found.');

    const orders = await prisma.order.findMany({
      where: {
        storeId,
        customerId,
        status: { not: 'CANCELLED' },
      },
      orderBy: { createdAt: 'asc' },
    });

    const ordersCount = orders.length;
    const totalSpent = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    const averageOrderValue =
      ordersCount > 0 ? Math.round((totalSpent / ordersCount) * 100) / 100 : 0;
    const firstOrderDate = orders[0]?.createdAt || null;
    const lastOrderDate = orders[orders.length - 1]?.createdAt || null;

    return prisma.customer.update({
      where: { id: customerId },
      data: {
        ordersCount,
        totalSpent,
        averageOrderValue,
        firstOrderDate,
        lastOrderDate,
      },
    });
  },

  /**
   * Link all existing guest orders matching this customer's email.
   */
  async linkGuestOrders(storeId: string, customerId: string) {
    const customer = await prisma.customer.findFirst({ where: { id: customerId, storeId } });
    if (!customer) throw new Error('Customer not found.');

    const guestOrders = await prisma.order.findMany({
      where: {
        storeId,
        guestEmail: { equals: customer.email, mode: 'insensitive' },
        customerId: null,
      },
    });

    if (guestOrders.length === 0) {
      return { success: true, linkedCount: 0 };
    }

    await prisma.order.updateMany({
      where: { id: { in: guestOrders.map((o) => o.id) }, storeId },
      data: { customerId },
    });

    await this.recalculateCustomerMetrics(storeId, customerId);

    await prisma.customerActivity.create({
      data: {
        customerId,
        action: 'GUEST_ORDERS_LINKED',
        description: `Linked ${guestOrders.length} previous guest order(s)`,
        actorName: 'System',
      },
    });

    return { success: true, linkedCount: guestOrders.length };
  },
};
export default CustomerService;
