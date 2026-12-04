import prisma from '../lib/database/prisma';
import CustomerService from '../services/CustomerService';
import CustomerAddressService from '../services/CustomerAddressService';
import CustomerTagService from '../services/CustomerTagService';
import CustomerSegmentService from '../services/CustomerSegmentService';
import CustomerBulkService from '../services/CustomerBulkService';
import CustomerCsvService from '../services/CustomerCsvService';
import CustomerAnalyticsService from '../services/CustomerAnalyticsService';

async function runCustomerTests() {
  console.log('🚀 Starting Comprehensive Shopify Customer Management Engine Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: any, testName: string, details?: any) {
    if (Boolean(condition)) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`, details ? details : '');
      failed++;
    }
  }

  const timestamp = Date.now();
  const testEmail = `test.customer.${timestamp}@example.com`;

  try {
    const defaultStore = await prisma.store.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!defaultStore) throw new Error('No store found in DB for testing.');
    const storeId = defaultStore.id;

    // -------------------------------------------------------------
    // Test 1: Customer Creation with Addresses, Tags & Marketing Consent
    // -------------------------------------------------------------
    console.log('--- Test 1: Customer Creation ---');
    const createdCustomer = await CustomerService.create(
      storeId,
      {
        firstName: 'Elena',
        lastName: 'Rostova',
        email: testEmail,
        phone: '+1 (555) 234-5678',
        tags: ['VIP', 'New York', 'Wholesale'],
        notes: 'Preferred client. Requested priority shipping.',
        taxExempt: true,
        taxExemptions: 'Government Contractor',
        emailMarketingConsent: 'SUBSCRIBED',
        emailConsentSource: 'ADMIN_PANEL',
        smsMarketingConsent: 'SUBSCRIBED',
        locale: 'en',
        currency: 'USD',
        addresses: [
          {
            firstName: 'Elena',
            lastName: 'Rostova',
            company: 'Aura Studio',
            address1: '450 Lexington Ave',
            address2: 'Suite 1400',
            city: 'New York',
            state: 'NY',
            postalCode: '10017',
            country: 'United States',
            phone: '+1 (555) 234-5678',
            isDefaultShipping: true,
            isDefaultBilling: true,
          },
        ],
      },
      'Test Suite Admin'
    );

    assert(Boolean(createdCustomer?.id), 'Customer created in Postgres with valid ID');
    assert(createdCustomer.email === testEmail, 'Normalized email stored correctly');
    assert(createdCustomer.taxExempt === true, 'Tax exempt status persisted');
    assert(createdCustomer.emailMarketingConsent === 'SUBSCRIBED', 'Email marketing consent saved');

    // -------------------------------------------------------------
    // Test 2: Duplicate Email Validation
    // -------------------------------------------------------------
    console.log('\n--- Test 2: Duplicate Email Rejection ---');
    let duplicateRejected = false;
    try {
      await CustomerService.create(storeId, {
        firstName: 'Duplicate',
        lastName: 'Attempt',
        email: testEmail,
      });
    } catch (err: any) {
      duplicateRejected = err.message.includes('already exists');
    }
    assert(duplicateRejected, 'System strictly rejects duplicate customer email');

    // -------------------------------------------------------------
    // Test 3: Edit Customer Information
    // -------------------------------------------------------------
    console.log('\n--- Test 3: Customer Information Updates ---');
    const updatedCustomer = await CustomerService.update(
      storeId,
      createdCustomer.id,
      {
        firstName: 'Elena Maria',
        phone: '+1 (555) 999-8888',
        taxExempt: false,
      },
      'Test Suite Admin'
    );

    assert(updatedCustomer.firstName === 'Elena Maria', 'Customer first name updated');
    assert(updatedCustomer.phone === '+1 (555) 999-8888', 'Customer phone updated');
    assert(updatedCustomer.taxExempt === false, 'Tax exempt status updated');

    // -------------------------------------------------------------
    // Test 4: Multiple Addresses & Default Address Management
    // -------------------------------------------------------------
    console.log('\n--- Test 4: Address Management ---');
    const secondAddress = await CustomerAddressService.addAddress(
      storeId,
      createdCustomer.id,
      {
        firstName: 'Elena',
        lastName: 'Rostova',
        company: 'Summer Villa',
        address1: '120 Ocean Drive',
        city: 'Miami',
        state: 'FL',
        postalCode: '33139',
        country: 'United States',
        isDefaultShipping: false,
        isDefaultBilling: false,
      },
      'Test Suite Admin'
    );

    assert(Boolean(secondAddress?.id), 'Second address added to customer');

    // Change default shipping to second address
    const defaultRes = await CustomerAddressService.setDefault(
      storeId,
      secondAddress.id,
      'shipping',
      'Test Suite Admin'
    );
    assert(defaultRes.isDefaultShipping === true, 'Promoted second address to default shipping');

    const firstAddrReloaded = await prisma.customerAddress.findFirst({
      where: { customerId: createdCustomer.id, id: { not: secondAddress.id } },
    });
    assert(
      firstAddrReloaded?.isDefaultShipping === false,
      'Previous default shipping address was cleanly unset'
    );

    // Delete second address
    await CustomerAddressService.deleteAddress(storeId, secondAddress.id, 'Test Suite Admin');
    const postDeleteAddr = await prisma.customerAddress.findUnique({
      where: { id: secondAddress.id },
    });
    assert(postDeleteAddr === null, 'Address successfully deleted');

    // -------------------------------------------------------------
    // Test 5: Reusable Customer Tagging System
    // -------------------------------------------------------------
    console.log('\n--- Test 5: Reusable Tags ---');
    await CustomerTagService.addTag(storeId, createdCustomer.id, 'LoyaltyGold', 'Test Suite Admin');
    const tagsAfterAdd = await prisma.customer.findUnique({
      where: { id: createdCustomer.id },
      select: { tags: true },
    });
    assert(
      Boolean(tagsAfterAdd?.tags?.includes('LoyaltyGold')),
      'Added tag "LoyaltyGold" to customer'
    );

    // Duplicate tag prevention
    await CustomerTagService.addTag(storeId, createdCustomer.id, 'loyaltygold', 'Test Suite Admin');
    const allTags = await CustomerTagService.getAllTags(storeId);
    assert(allTags.includes('LoyaltyGold'), 'Tag is registered in platform tag directory');

    await CustomerTagService.removeTag(storeId, createdCustomer.id, 'LoyaltyGold', 'Test Suite Admin');
    const tagsAfterRemove = await prisma.customer.findUnique({
      where: { id: createdCustomer.id },
      select: { tags: true },
    });
    assert(
      !tagsAfterRemove?.tags?.includes('LoyaltyGold'),
      'Removed tag "LoyaltyGold" cleanly'
    );

    // -------------------------------------------------------------
    // Test 6: Search & Filtering Engine
    // -------------------------------------------------------------
    console.log('\n--- Test 6: Customer Search & Filters ---');
    const searchRes = await CustomerService.getAll(storeId, { search: 'Elena Maria' });
    assert(
      searchRes.customers.some((c) => c.id === createdCustomer.id),
      'Customer found via name search'
    );

    const emailSearchRes = await CustomerService.getAll(storeId, { search: testEmail });
    assert(
      emailSearchRes.customers.some((c) => c.id === createdCustomer.id),
      'Customer found via email search'
    );

    const filterNoOrders = await CustomerService.getAll(storeId, { ordersCountCategory: 'none' });
    assert(
      filterNoOrders.customers.some((c) => c.id === createdCustomer.id),
      'Customer correctly identified under "No Orders" filter'
    );

    // -------------------------------------------------------------
    // Test 7: Linking Guest Orders & Lifetime Statistics
    // -------------------------------------------------------------
    console.log('\n--- Test 7: Guest Order Association & Stat Synchronization ---');
    // Simulate a guest order placed with customer's email
    const orderNum = `#TEST-${timestamp.toString().slice(-4)}`;
    const guestOrder = await prisma.order.create({
      data: {
        storeId,
        orderNumber: orderNum,
        guestEmail: testEmail,
        status: 'CONFIRMED',
        financialStatus: 'PAID',
        fulfillmentStatus: 'UNFULFILLED',
        totalPrice: 249.5,
        shippingAddress: JSON.stringify({ firstName: 'Elena', lastName: 'Rostova', city: 'New York' }),
      },
    });

    // Link guest orders
    const linkRes = await CustomerService.linkGuestOrders(storeId, createdCustomer.id);
    assert(linkRes.linkedCount >= 1, 'Successfully linked unassigned guest order to customer profile');

    const customerWithOrder = await CustomerService.getById(storeId, createdCustomer.id);
    assert(
      customerWithOrder?.computedStats?.ordersCount === 1,
      'Customer orders count updated to 1',
      customerWithOrder?.computedStats?.ordersCount
    );
    assert(
      customerWithOrder?.computedStats?.totalSpent === 249.5,
      'Customer total spent synchronized to $249.50',
      customerWithOrder?.computedStats?.totalSpent
    );
    assert(
      customerWithOrder?.computedStats?.averageOrderValue === 249.5,
      'Customer AOV correctly computed as $249.50',
      customerWithOrder?.computedStats?.averageOrderValue
    );

    // -------------------------------------------------------------
    // Test 8: Dynamic Customer Segments
    // -------------------------------------------------------------
    console.log('\n--- Test 8: Customer Segments Engine ---');
    const segmentName = `High Spenders ${timestamp}`;
    const segment = await CustomerSegmentService.createSegment(
      storeId,
      segmentName,
      'Customers who spent >= $200 and have at least 1 order',
      {
        conjunction: 'AND',
        conditions: [
          { field: 'orders_count', operator: 'greater_than_or_equal', value: 1 },
          { field: 'total_spent', operator: 'greater_than_or_equal', value: 200 },
        ],
      }
    );

    assert(Boolean(segment?.id), 'Dynamic customer segment created with rule definition');

    const segmentEval = await CustomerSegmentService.evaluateSegment(storeId, {
      conjunction: 'AND',
      conditions: [
        { field: 'orders_count', operator: 'greater_than_or_equal', value: 1 },
        { field: 'total_spent', operator: 'greater_than_or_equal', value: 200 },
      ],
    });

    assert(
      segmentEval.customers.some((c) => c.id === createdCustomer.id),
      'Customer Elena Maria matches segment rules based on real database records'
    );

    // Test OR logic segment
    const orSegmentEval = await CustomerSegmentService.evaluateSegment(storeId, {
      conjunction: 'OR',
      conditions: [
        { field: 'email_consent', operator: 'equals', value: 'SUBSCRIBED' },
        { field: 'total_spent', operator: 'greater_than', value: 10000 },
      ],
    });
    assert(
      orSegmentEval.customers.some((c) => c.id === createdCustomer.id),
      'Customer matches OR condition segment via email consent'
    );

    // -------------------------------------------------------------
    // Test 9: Internal Admin Notes
    // -------------------------------------------------------------
    console.log('\n--- Test 9: Internal Admin Notes ---');
    const note = await CustomerService.addNote(
      storeId,
      createdCustomer.id,
      'Client requested eco-friendly packaging for all future orders.',
      'Staff Manager'
    );
    assert(Boolean(note?.id), 'Admin note added to customer');

    const profileWithNotes = await CustomerService.getById(storeId, createdCustomer.id);
    assert(
      profileWithNotes?.customerNotes.some((n: any) => n.id === note.id),
      'Note appears in customer profile notes list'
    );

    await CustomerService.deleteNote(storeId, note.id, 'Staff Manager');
    const profileAfterNoteDelete = await CustomerService.getById(storeId, createdCustomer.id);
    assert(
      !profileAfterNoteDelete?.customerNotes.some((n: any) => n.id === note.id),
      'Note deleted successfully'
    );

    // -------------------------------------------------------------
    // Test 10: Activity Timeline Audit
    // -------------------------------------------------------------
    console.log('\n--- Test 10: Customer Activity Timeline ---');
    const profileWithTimeline = await CustomerService.getById(storeId, createdCustomer.id);
    assert(
      profileWithTimeline?.activities.length! >= 3,
      'Activity timeline logged customer events (creation, address, tag, order linking)',
      { count: profileWithTimeline?.activities.length }
    );
    assert(
      profileWithTimeline?.activities.some((a: any) => a.action === 'CUSTOMER_CREATED'),
      'Timeline contains CUSTOMER_CREATED event'
    );

    // -------------------------------------------------------------
    // Test 11: Bulk Customer Actions
    // -------------------------------------------------------------
    console.log('\n--- Test 11: Bulk Customer Actions ---');
    const bulkTagRes = await CustomerBulkService.executeBulkAction(storeId, {
      action: 'ADD_TAGS',
      customerIds: [createdCustomer.id],
      payload: { tags: 'BulkTested, SummerSale' },
    });
    assert(bulkTagRes.success && bulkTagRes.affectedCount === 1, 'Bulk ADD_TAGS executed');

    const bulkEmailRes = await CustomerBulkService.executeBulkAction(storeId, {
      action: 'UNSUBSCRIBE_EMAIL',
      customerIds: [createdCustomer.id],
    });
    assert(bulkEmailRes.success, 'Bulk UNSUBSCRIBE_EMAIL executed');
    const custAfterUnsub = await prisma.customer.findUnique({
      where: { id: createdCustomer.id },
      select: { emailMarketingConsent: true },
    });
    assert(
      custAfterUnsub?.emailMarketingConsent === 'NOT_SUBSCRIBED',
      'Customer marketing consent updated to NOT_SUBSCRIBED via bulk action'
    );

    // -------------------------------------------------------------
    // Test 12: Shopify-Compatible CSV Export
    // -------------------------------------------------------------
    console.log('\n--- Test 12: CSV Export ---');
    const csvExport = await CustomerCsvService.exportToCsv(storeId, {
      customerIds: [createdCustomer.id],
    });
    assert(csvExport.includes('First Name,Last Name,Email'), 'CSV export includes Shopify headers');
    assert(csvExport.includes(testEmail), 'CSV export includes customer email');
    assert(csvExport.includes('Elena Maria'), 'CSV export includes updated customer name');

    // -------------------------------------------------------------
    // Test 13: Shopify-Compatible CSV Import
    // -------------------------------------------------------------
    console.log('\n--- Test 13: CSV Import ---');
    const importEmail = `csv.imported.${timestamp}@example.com`;
    const sampleCsv = `First Name,Last Name,Email,Phone,Accepts Email Marketing,Accepts SMS Marketing,Tags,Company,Address1,City,Province,Country,Zip
Marcus,Vance,${importEmail},+15551112222,yes,no,VIP,Vance Tech,100 Wall St,New York,NY,United States,10005`;

    const importRes = await CustomerCsvService.importFromCsv(storeId, sampleCsv, 'CSV Test Suite');
    assert(importRes.success, 'CSV Import executed with 0 errors', importRes.errors);
    assert(importRes.importedCount === 1, 'Imported 1 new customer from CSV');

    const importedCust = await prisma.customer.findUnique({
      where: { storeId_email: { storeId, email: importEmail } },
      include: { addresses: true },
    });
    assert(Boolean(importedCust), 'Imported customer exists in database');
    assert(importedCust?.emailMarketingConsent === 'SUBSCRIBED', 'Imported email consent = SUBSCRIBED');
    assert(importedCust?.addresses.length === 1, 'Imported customer address attached');
    assert(importedCust?.addresses[0].city === 'New York', 'Imported address city matches "New York"');

    // -------------------------------------------------------------
    // Test 14: Customer Analytics
    // -------------------------------------------------------------
    console.log('\n--- Test 14: Customer Real-Time Analytics ---');
    const analytics = await CustomerAnalyticsService.getAnalyticsSummary(storeId);
    assert(analytics.totalCustomers >= 2, 'Total customers count calculated');
    assert(analytics.totalRevenue >= 249.5, 'Total revenue calculated from real records');
    assert(analytics.averageCustomerLifetimeValue > 0, 'Average Customer Lifetime Value computed');
    assert(Array.isArray(analytics.customersByCountry), 'Geographic location distribution calculated');

    // -------------------------------------------------------------
    // Test 15: Privacy & GDPR Anonymization
    // -------------------------------------------------------------
    console.log('\n--- Test 15: GDPR Personal Data Anonymization ---');
    const anonymizeRes = await CustomerService.anonymize(storeId, createdCustomer.id, 'Compliance Officer');
    assert(anonymizeRes.success, 'Customer anonymization completed');

    const anonymizedCust = await prisma.customer.findUnique({
      where: { id: createdCustomer.id },
      include: { addresses: true, customerNotes: true },
    });
    assert(anonymizedCust?.firstName === 'Anonymized', 'Personal first name wiped to "Anonymized"');
    assert(anonymizedCust?.phone === null, 'Personal phone number wiped');
    assert(anonymizedCust?.addresses.length === 0, 'Personal address records wiped');
    assert(anonymizedCust?.customerNotes.length === 0, 'Internal notes wiped');
    assert(anonymizedCust?.state === 'DISABLED', 'Customer account disabled');

    // Verify order record was safely preserved
    const preservedOrder = await prisma.order.findUnique({ where: { id: guestOrder.id } });
    assert(Boolean(preservedOrder), 'Financial order record safely preserved after GDPR anonymization');

    // -------------------------------------------------------------
    // Test 16: Safe Deletion vs Anonymization
    // -------------------------------------------------------------
    console.log('\n--- Test 16: Safe Customer Deletion Policy ---');
    // Customer with orders cannot be permanently wiped
    const deleteAttempt = await CustomerService.delete(storeId, createdCustomer.id);
    assert(
      deleteAttempt.action === 'ANONYMIZED',
      'System prevents permanent deletion of customer with orders, preserving accounting integrity'
    );

    // Customer with 0 orders CAN be permanently wiped
    const deleteImported = await CustomerService.delete(storeId, importedCust!.id);
    assert(
      deleteImported.action === 'DELETED',
      'Customer with 0 orders was permanently deleted'
    );

    // -------------------------------------------------------------
    // Cleanup
    // -------------------------------------------------------------
    console.log('\n--- Cleanup ---');
    await prisma.customerSegment.delete({ where: { id: segment.id } });
    await prisma.order.delete({ where: { id: guestOrder.id } });
    await prisma.customer.delete({ where: { id: createdCustomer.id } });
    console.log('  🧹 Cleaned up temporary test data from database.\n');

    console.log(`========================================`);
    console.log(`Test Suite Completed: ${passed} Passed, ${failed} Failed`);
    console.log(`========================================`);

    if (failed > 0) process.exit(1);
  } catch (error) {
    console.error('Unhandled error during test execution:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runCustomerTests();
