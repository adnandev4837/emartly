import prisma from '@/lib/database/prisma';
import { BulkCustomerActionInput } from '@/types/customer';
import CustomerTagService from './CustomerTagService';
import CustomerService from './CustomerService';

export class CustomerBulkService {
  static async executeBulkAction(
    storeId: string,
    input: BulkCustomerActionInput,
    actorName: string = 'Admin'
  ): Promise<{
    success: boolean;
    affectedCount: number;
    message: string;
    errors?: string[];
  }> {
    const { action, customerIds, payload } = input;
    if (!customerIds || customerIds.length === 0) {
      return { success: false, affectedCount: 0, message: 'No customer IDs provided' };
    }

    try {
      const ownedCustomers = await prisma.customer.findMany({
        where: { id: { in: customerIds }, storeId },
        select: { id: true },
      });
      const scopedIds = ownedCustomers.map((c) => c.id);
      if (scopedIds.length === 0) {
        return { success: false, affectedCount: 0, message: 'No matching customers found in this store' };
      }

      switch (action) {
        case 'ADD_TAGS': {
          const tags: string[] = (payload?.tags || '')
            .split(',')
            .map((t: string) => t.trim())
            .filter(Boolean);

          if (tags.length === 0) {
            return { success: false, affectedCount: 0, message: 'No tags specified' };
          }

          const res = await CustomerTagService.bulkAddTags(storeId, scopedIds, tags, actorName);
          return {
            success: true,
            affectedCount: res.affected,
            message: `Added tags to ${res.affected} customer(s)`,
          };
        }

        case 'REMOVE_TAGS': {
          const tags: string[] = (payload?.tags || '')
            .split(',')
            .map((t: string) => t.trim())
            .filter(Boolean);

          if (tags.length === 0) {
            return { success: false, affectedCount: 0, message: 'No tags specified' };
          }

          const res = await CustomerTagService.bulkRemoveTags(storeId, scopedIds, tags, actorName);
          return {
            success: true,
            affectedCount: res.affected,
            message: `Removed tags from ${res.affected} customer(s)`,
          };
        }

        case 'SUBSCRIBE_EMAIL': {
          const res = await prisma.customer.updateMany({
            where: { id: { in: scopedIds }, storeId },
            data: {
              emailMarketingConsent: 'SUBSCRIBED',
              emailConsentUpdatedAt: new Date(),
              emailConsentSource: 'ADMIN_BULK',
            },
          });

          await prisma.customerMarketingConsent.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              channel: 'EMAIL',
              state: 'SUBSCRIBED',
              source: 'ADMIN_BULK',
            })),
          });

          await prisma.customerActivity.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              action: 'MARKETING_CONSENT_CHANGED',
              description: 'Subscribed to email marketing via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Subscribed ${res.count} customer(s) to email marketing`,
          };
        }

        case 'UNSUBSCRIBE_EMAIL': {
          const res = await prisma.customer.updateMany({
            where: { id: { in: scopedIds }, storeId },
            data: {
              emailMarketingConsent: 'NOT_SUBSCRIBED',
              emailConsentUpdatedAt: new Date(),
              emailConsentSource: 'ADMIN_BULK',
            },
          });

          await prisma.customerMarketingConsent.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              channel: 'EMAIL',
              state: 'UNSUBSCRIBED',
              source: 'ADMIN_BULK',
            })),
          });

          await prisma.customerActivity.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              action: 'MARKETING_CONSENT_CHANGED',
              description: 'Unsubscribed from email marketing via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Unsubscribed ${res.count} customer(s) from email marketing`,
          };
        }

        case 'SET_TAX_EXEMPT': {
          const res = await prisma.customer.updateMany({
            where: { id: { in: scopedIds }, storeId },
            data: { taxExempt: true },
          });

          await prisma.customerActivity.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              action: 'TAX_EXEMPT_CHANGED',
              description: 'Customer set as tax exempt via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Marked ${res.count} customer(s) as tax exempt`,
          };
        }

        case 'REMOVE_TAX_EXEMPT': {
          const res = await prisma.customer.updateMany({
            where: { id: { in: scopedIds }, storeId },
            data: { taxExempt: false },
          });

          await prisma.customerActivity.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              action: 'TAX_EXEMPT_CHANGED',
              description: 'Customer tax exempt status removed via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Removed tax exempt status from ${res.count} customer(s)`,
          };
        }

        case 'SET_STATE': {
          const newState = payload?.state || 'ENABLED';
          const res = await prisma.customer.updateMany({
            where: { id: { in: scopedIds }, storeId },
            data: { state: newState },
          });

          await prisma.customerActivity.createMany({
            data: scopedIds.map((id) => ({
              customerId: id,
              action: 'STATUS_UPDATED',
              description: `Customer account status set to ${newState} via bulk action`,
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Updated account status for ${res.count} customer(s)`,
          };
        }

        case 'ANONYMIZE': {
          let anonymizedCount = 0;
          for (const id of scopedIds) {
            await CustomerService.anonymize(storeId, id, actorName);
            anonymizedCount++;
          }
          return {
            success: true,
            affectedCount: anonymizedCount,
            message: `Anonymized personal data for ${anonymizedCount} customer(s)`,
          };
        }

        case 'DELETE': {
          let deletedCount = 0;
          let anonymizedCount = 0;
          for (const id of scopedIds) {
            const res = await CustomerService.delete(storeId, id, actorName);
            if (res.action === 'DELETED') deletedCount++;
            else anonymizedCount++;
          }

          const message =
            anonymizedCount > 0
              ? `Deleted ${deletedCount} customer(s); anonymized ${anonymizedCount} customer(s) with order history to preserve accounting records.`
              : `Deleted ${deletedCount} customer(s)`;

          return {
            success: true,
            affectedCount: deletedCount + anonymizedCount,
            message,
          };
        }

        default:
          return { success: false, affectedCount: 0, message: `Unknown action: ${action}` };
      }
    } catch (error: any) {
      console.error('Error in CustomerBulkService.executeBulkAction:', error);
      return {
        success: false,
        affectedCount: 0,
        message: error.message || 'Bulk action failed',
      };
    }
  }
}
export default CustomerBulkService;
