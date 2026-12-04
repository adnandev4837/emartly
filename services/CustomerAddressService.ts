import prisma from '@/lib/database/prisma';
import { CustomerAddressInput } from '@/types/customer';

export const CustomerAddressService = {
  /**
   * Add a new address to a customer.
   */
  async addAddress(
    storeId: string,
    customerId: string,
    data: CustomerAddressInput,
    actorName: string = 'Admin'
  ) {
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
      include: { addresses: true },
    });
    if (!customer) throw new Error('Customer not found.');

    const isFirstAddress = customer.addresses.length === 0;
    const isDefaultShipping = data.isDefaultShipping ?? isFirstAddress;
    const isDefaultBilling = data.isDefaultBilling ?? isFirstAddress;

    return prisma.$transaction(async (tx) => {
      // If setting this address as default, unset previous defaults
      if (isDefaultShipping) {
        await tx.customerAddress.updateMany({
          where: { customerId, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      if (isDefaultBilling) {
        await tx.customerAddress.updateMany({
          where: { customerId, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }

      const address = await tx.customerAddress.create({
        data: {
          customerId,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          company: data.company?.trim() || null,
          address1: data.address1.trim(),
          address2: data.address2?.trim() || null,
          city: data.city.trim(),
          state: data.state.trim(),
          postalCode: data.postalCode.trim(),
          country: data.country?.trim() || 'United States',
          phone: data.phone?.trim() || null,
          isDefaultShipping,
          isDefaultBilling,
        },
      });

      await tx.customerActivity.create({
        data: {
          customerId,
          action: 'ADDRESS_ADDED',
          description: `Added address: ${address.address1}, ${address.city}, ${address.country}`,
          actorName,
        },
      });

      return address;
    });
  },

  /**
   * Update an existing address.
   */
  async updateAddress(
    storeId: string,
    addressId: string,
    data: CustomerAddressInput,
    actorName: string = 'Admin'
  ) {
    const existing = await prisma.customerAddress.findFirst({
      where: { id: addressId, customer: { storeId } },
    });
    if (!existing) throw new Error('Address not found.');

    return prisma.$transaction(async (tx) => {
      // If making default shipping/billing, clear previous defaults
      if (data.isDefaultShipping && !existing.isDefaultShipping) {
        await tx.customerAddress.updateMany({
          where: { customerId: existing.customerId, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      if (data.isDefaultBilling && !existing.isDefaultBilling) {
        await tx.customerAddress.updateMany({
          where: { customerId: existing.customerId, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }

      const updated = await tx.customerAddress.update({
        where: { id: addressId },
        data: {
          firstName: data.firstName !== undefined ? data.firstName.trim() : existing.firstName,
          lastName: data.lastName !== undefined ? data.lastName.trim() : existing.lastName,
          company: data.company !== undefined ? data.company?.trim() || null : existing.company,
          address1: data.address1 !== undefined ? data.address1.trim() : existing.address1,
          address2: data.address2 !== undefined ? data.address2?.trim() || null : existing.address2,
          city: data.city !== undefined ? data.city.trim() : existing.city,
          state: data.state !== undefined ? data.state.trim() : existing.state,
          postalCode: data.postalCode !== undefined ? data.postalCode.trim() : existing.postalCode,
          country: data.country !== undefined ? data.country.trim() : existing.country,
          phone: data.phone !== undefined ? data.phone?.trim() || null : existing.phone,
          isDefaultShipping:
            data.isDefaultShipping !== undefined ? data.isDefaultShipping : existing.isDefaultShipping,
          isDefaultBilling:
            data.isDefaultBilling !== undefined ? data.isDefaultBilling : existing.isDefaultBilling,
        },
      });

      await tx.customerActivity.create({
        data: {
          customerId: existing.customerId,
          action: 'ADDRESS_UPDATED',
          description: `Updated address: ${updated.address1}, ${updated.city}`,
          actorName,
        },
      });

      return updated;
    });
  },

  /**
   * Delete address and reassign default if needed.
   */
  async deleteAddress(storeId: string, addressId: string, actorName: string = 'Admin') {
    const existing = await prisma.customerAddress.findFirst({
      where: { id: addressId, customer: { storeId } },
    });
    if (!existing) throw new Error('Address not found.');

    return prisma.$transaction(async (tx) => {
      await tx.customerAddress.delete({ where: { id: addressId } });

      // If deleted address was default, promote another address to default
      if (existing.isDefaultShipping || existing.isDefaultBilling) {
        const remaining = await tx.customerAddress.findFirst({
          where: { customerId: existing.customerId },
          orderBy: { createdAt: 'asc' },
        });
        if (remaining) {
          await tx.customerAddress.update({
            where: { id: remaining.id },
            data: {
              isDefaultShipping: existing.isDefaultShipping ? true : remaining.isDefaultShipping,
              isDefaultBilling: existing.isDefaultBilling ? true : remaining.isDefaultBilling,
            },
          });
        }
      }

      await tx.customerActivity.create({
        data: {
          customerId: existing.customerId,
          action: 'ADDRESS_DELETED',
          description: `Deleted address: ${existing.address1}, ${existing.city}`,
          actorName,
        },
      });

      return { success: true };
    });
  },

  /**
   * Set address as default shipping and/or billing.
   */
  async setDefault(
    storeId: string,
    addressId: string,
    type: 'shipping' | 'billing' | 'both',
    actorName: string = 'Admin'
  ) {
    const existing = await prisma.customerAddress.findFirst({
      where: { id: addressId, customer: { storeId } },
    });
    if (!existing) throw new Error('Address not found.');

    const customerId = existing.customerId;

    return prisma.$transaction(async (tx) => {
      if (type === 'shipping' || type === 'both') {
        await tx.customerAddress.updateMany({
          where: { customerId, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      if (type === 'billing' || type === 'both') {
        await tx.customerAddress.updateMany({
          where: { customerId, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }

      const updated = await tx.customerAddress.update({
        where: { id: addressId },
        data: {
          isDefaultShipping: type === 'shipping' || type === 'both' ? true : existing.isDefaultShipping,
          isDefaultBilling: type === 'billing' || type === 'both' ? true : existing.isDefaultBilling,
        },
      });

      await tx.customerActivity.create({
        data: {
          customerId,
          action: 'DEFAULT_ADDRESS_CHANGED',
          description: `Set address (${updated.address1}) as default ${type}`,
          actorName,
        },
      });

      return updated;
    });
  },
};
export default CustomerAddressService;
