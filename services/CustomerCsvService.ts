import prisma from '@/lib/database/prisma';
import CustomerService from './CustomerService';

export class CustomerCsvService {
  /**
   * Escape cell for RFC 4180 CSV compliance.
   */
  private static escapeCsvCell(val: any): string {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  /**
   * Parse raw CSV with multiline quotes into rows.
   */
  private static parseCsv(csvText: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let insideQuotes = false;
    let i = 0;

    while (i < csvText.length) {
      const char = csvText[i];
      const nextChar = csvText[i + 1];

      if (insideQuotes) {
        if (char === '"') {
          if (nextChar === '"') {
            currentCell += '"';
            i += 2;
            continue;
          } else {
            insideQuotes = false;
            i++;
            continue;
          }
        } else {
          currentCell += char;
          i++;
          continue;
        }
      } else {
        if (char === '"') {
          insideQuotes = true;
          i++;
          continue;
        } else if (char === ',') {
          currentRow.push(currentCell.trim());
          currentCell = '';
          i++;
          continue;
        } else if (char === '\r') {
          if (nextChar === '\n') i++;
          currentRow.push(currentCell.trim());
          currentCell = '';
          if (currentRow.some((c) => c !== '')) rows.push(currentRow);
          currentRow = [];
          i++;
          continue;
        } else if (char === '\n') {
          currentRow.push(currentCell.trim());
          currentCell = '';
          if (currentRow.some((c) => c !== '')) rows.push(currentRow);
          currentRow = [];
          i++;
          continue;
        } else {
          currentCell += char;
          i++;
          continue;
        }
      }
    }

    if (currentCell || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) rows.push(currentRow);
    }

    return rows;
  }

  /**
   * Export customers to Shopify-compatible CSV format.
   */
  static async exportToCsv(storeId: string, params?: { customerIds?: string[]; where?: any }): Promise<string> {
    const where: any = { ...(params?.where || {}), storeId };
    if (params?.customerIds && params.customerIds.length > 0) {
      where.id = { in: params.customerIds };
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        addresses: {
          orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Accepts Email Marketing',
      'Accepts SMS Marketing',
      'Total Spent',
      'Total Orders',
      'Tags',
      'Note',
      'Tax Exempt',
      'Company',
      'Address1',
      'Address2',
      'City',
      'Province',
      'Country',
      'Zip',
    ];

    const lines: string[] = [headers.join(',')];

    for (const c of customers) {
      const defaultAddr = c.addresses[0];
      const row = [
        c.firstName,
        c.lastName,
        c.email,
        c.phone || '',
        c.emailMarketingConsent === 'SUBSCRIBED' ? 'yes' : 'no',
        c.smsMarketingConsent === 'SUBSCRIBED' ? 'yes' : 'no',
        c.totalSpent.toFixed(2),
        String(c.ordersCount),
        c.tags || '',
        c.notes || '',
        c.taxExempt ? 'yes' : 'no',
        defaultAddr?.company || '',
        defaultAddr?.address1 || '',
        defaultAddr?.address2 || '',
        defaultAddr?.city || '',
        defaultAddr?.state || '',
        defaultAddr?.country || '',
        defaultAddr?.postalCode || '',
      ];

      lines.push(row.map((val) => this.escapeCsvCell(val)).join(','));
    }

    return lines.join('\n');
  }

  /**
   * Import customers from Shopify-compatible CSV format.
   */
  static async importFromCsv(
    storeId: string,
    csvText: string,
    actorName: string = 'Admin CSV Import'
  ): Promise<{
    success: boolean;
    importedCount: number;
    updatedCount: number;
    failedCount: number;
    errors: string[];
  }> {
    const rawRows = this.parseCsv(csvText);
    if (rawRows.length < 2) {
      return {
        success: false,
        importedCount: 0,
        updatedCount: 0,
        failedCount: 0,
        errors: ['CSV file must contain a header row and at least one data row.'],
      };
    }

    const header = rawRows[0].map((h) => h.toLowerCase().trim());
    const dataRows = rawRows.slice(1);

    const getIdx = (aliases: string[]) => {
      for (const a of aliases) {
        const i = header.indexOf(a.toLowerCase());
        if (i !== -1) return i;
      }
      return -1;
    };

    const fnIdx = getIdx(['first name', 'firstname']);
    const lnIdx = getIdx(['last name', 'lastname']);
    const emailIdx = getIdx(['email', 'customer email']);
    const phoneIdx = getIdx(['phone', 'phone number']);
    const emailConsentIdx = getIdx(['accepts email marketing', 'email marketing']);
    const smsConsentIdx = getIdx(['accepts sms marketing', 'sms marketing']);
    const tagsIdx = getIdx(['tags']);
    const notesIdx = getIdx(['note', 'notes']);
    const taxExemptIdx = getIdx(['tax exempt']);
    const companyIdx = getIdx(['company']);
    const addr1Idx = getIdx(['address1', 'address line 1']);
    const addr2Idx = getIdx(['address2', 'address line 2']);
    const cityIdx = getIdx(['city']);
    const stateIdx = getIdx(['province', 'state', 'province code']);
    const countryIdx = getIdx(['country', 'country code']);
    const zipIdx = getIdx(['zip', 'postal code', 'postalcode']);

    if (emailIdx === -1) {
      return {
        success: false,
        importedCount: 0,
        updatedCount: 0,
        failedCount: 0,
        errors: ['CSV must contain an "Email" column.'],
      };
    }

    let importedCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (let r = 0; r < dataRows.length; r++) {
      const row = dataRows[r];
      const email = row[emailIdx]?.trim().toLowerCase();

      if (!email || !email.includes('@')) {
        failedCount++;
        errors.push(`Row ${r + 2}: Invalid or missing email address`);
        continue;
      }

      const firstName = (fnIdx !== -1 && row[fnIdx]?.trim()) || 'Customer';
      const lastName = (lnIdx !== -1 && row[lnIdx]?.trim()) || '';
      const phone = (phoneIdx !== -1 && row[phoneIdx]?.trim()) || null;
      const tags = (tagsIdx !== -1 && row[tagsIdx]?.trim()) || null;
      const notes = (notesIdx !== -1 && row[notesIdx]?.trim()) || null;

      const emailConsentStr = (emailConsentIdx !== -1 && row[emailConsentIdx]?.trim().toLowerCase()) || '';
      const emailConsent = emailConsentStr === 'yes' || emailConsentStr === 'true' ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED';

      const smsConsentStr = (smsConsentIdx !== -1 && row[smsConsentIdx]?.trim().toLowerCase()) || '';
      const smsConsent = smsConsentStr === 'yes' || smsConsentStr === 'true' ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED';

      const taxExemptStr = (taxExemptIdx !== -1 && row[taxExemptIdx]?.trim().toLowerCase()) || '';
      const taxExempt = taxExemptStr === 'yes' || taxExemptStr === 'true';

      const addr1 = (addr1Idx !== -1 && row[addr1Idx]?.trim()) || '';
      const addr2 = (addr2Idx !== -1 && row[addr2Idx]?.trim()) || '';
      const city = (cityIdx !== -1 && row[cityIdx]?.trim()) || '';
      const state = (stateIdx !== -1 && row[stateIdx]?.trim()) || '';
      const country = (countryIdx !== -1 && row[countryIdx]?.trim()) || 'United States';
      const zip = (zipIdx !== -1 && row[zipIdx]?.trim()) || '';
      const company = (companyIdx !== -1 && row[companyIdx]?.trim()) || null;

      try {
        const existing = await prisma.customer.findUnique({
          where: { storeId_email: { storeId, email } },
          include: { addresses: true },
        });

        if (existing) {
          // Update existing customer
          const updatePayload: any = {};
          if (firstName && firstName !== 'Customer') updatePayload.firstName = firstName;
          if (lastName) updatePayload.lastName = lastName;
          if (phone) updatePayload.phone = phone;
          if (notes) updatePayload.notes = notes;
          if (taxExempt !== existing.taxExempt) updatePayload.taxExempt = taxExempt;
          if (emailConsent === 'SUBSCRIBED') {
            updatePayload.emailMarketingConsent = 'SUBSCRIBED';
            updatePayload.emailConsentUpdatedAt = new Date();
          }

          if (tags) {
            const currentTags = (existing.tags || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean);
            const newTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
            const combined = Array.from(new Set([...currentTags, ...newTags])).join(', ');
            updatePayload.tags = combined;
          }

          await prisma.customer.update({
            where: { id: existing.id },
            data: updatePayload,
          });

          // If address provided and customer has no address
          if (addr1 && city && existing.addresses.length === 0) {
            await prisma.customerAddress.create({
              data: {
                customerId: existing.id,
                firstName,
                lastName,
                company,
                address1: addr1,
                address2: addr2 || null,
                city,
                state: state || 'N/A',
                postalCode: zip || 'N/A',
                country,
                phone,
                isDefaultShipping: true,
                isDefaultBilling: true,
              },
            });
          }

          updatedCount++;
        } else {
          // Create new customer
          const addresses = addr1 && city
            ? [
                {
                  firstName,
                  lastName,
                  company,
                  address1: addr1,
                  address2: addr2 || null,
                  city,
                  state: state || 'N/A',
                  postalCode: zip || 'N/A',
                  country,
                  phone,
                  isDefaultShipping: true,
                  isDefaultBilling: true,
                },
              ]
            : [];

          await CustomerService.create(
            storeId,
            {
              firstName,
              lastName,
              email,
              phone,
              tags,
              notes,
              taxExempt,
              emailMarketingConsent: emailConsent as any,
              emailConsentSource: 'IMPORT',
              smsMarketingConsent: smsConsent as any,
              addresses,
            },
            actorName
          );

          importedCount++;
        }
      } catch (err: any) {
        failedCount++;
        errors.push(`Row ${r + 2} (${email}): ${err.message || 'Import failed'}`);
      }
    }

    return {
      success: errors.length === 0,
      importedCount,
      updatedCount,
      failedCount,
      errors,
    };
  }
}
export default CustomerCsvService;
