const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const ADMIN_MODULES = [
  { module: 'dashboard', name: 'Dashboard', category: 'Core Operations', actions: ['view'] },
  { module: 'products', name: 'Products', category: 'Core Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'collections', name: 'Collections', category: 'Core Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'inventory', name: 'Inventory', category: 'Core Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'customers', name: 'Customers', category: 'Core Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'orders', name: 'Orders & Drafts', category: 'Core Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'pages', name: 'Pages & Content', category: 'Online Store', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'menus', name: 'Navigation Menus', category: 'Online Store', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'filters', name: 'Storefront Filters', category: 'Online Store', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'media', name: 'Media Library', category: 'Online Store', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'customizer', name: 'Style Customizer', category: 'Online Store', actions: ['view', 'edit'] },
  { module: 'discounts', name: 'Discounts & Coupons', category: 'Marketing & Analytics', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'analytics', name: 'Analytics & Reports', category: 'Marketing & Analytics', actions: ['view'] },
  { module: 'shipping', name: 'Shipping & Delivery', category: 'Store Settings', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'payments', name: 'Payment Methods', category: 'Store Settings', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'checkout', name: 'Checkout Settings', category: 'Store Settings', actions: ['view', 'edit'] },
  { module: 'staff', name: 'Staff Management', category: 'Store Settings', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'roles', name: 'Roles & Permissions', category: 'Store Settings', actions: ['view', 'create', 'edit', 'delete'] },
  { module: 'settings', name: 'General Store Settings', category: 'Store Settings', actions: ['view', 'edit'] },
  { module: 'audit_logs', name: 'Audit Logs', category: 'Store Settings', actions: ['view'] },
];

const SYSTEM_ROLES = [
  {
    name: 'Owner',
    description: 'Permanent unrestricted access to all store operations, finances, settings, staff, and roles (Store Owner).',
    isSystem: true,
    all: true,
  },
  {
    name: 'Administrator',
    description: 'Full store operations management across products, orders, customers, and content.',
    isSystem: true,
    permissions: [
      'dashboard:view',
      'products:view', 'products:create', 'products:edit', 'products:delete',
      'collections:view', 'collections:create', 'collections:edit', 'collections:delete',
      'inventory:view', 'inventory:create', 'inventory:edit', 'inventory:delete',
      'customers:view', 'customers:create', 'customers:edit', 'customers:delete',
      'orders:view', 'orders:create', 'orders:edit', 'orders:delete',
      'pages:view', 'pages:create', 'pages:edit', 'pages:delete',
      'menus:view', 'menus:create', 'menus:edit', 'menus:delete',
      'filters:view', 'filters:create', 'filters:edit', 'filters:delete',
      'media:view', 'media:create', 'media:edit', 'media:delete',
      'customizer:view', 'customizer:edit',
      'discounts:view', 'discounts:create', 'discounts:edit', 'discounts:delete',
      'analytics:view',
      'shipping:view', 'shipping:create', 'shipping:edit', 'shipping:delete',
      'payments:view', 'payments:create', 'payments:edit', 'payments:delete',
      'checkout:view', 'checkout:edit',
      'staff:view',
      'roles:view',
      'settings:view', 'settings:edit',
      'audit_logs:view',
    ],
  },
  {
    name: 'Store Manager',
    description: 'Can manage daily catalog operations, fulfillment, customers, and promotions.',
    isSystem: true,
    permissions: [
      'dashboard:view',
      'products:view', 'products:create', 'products:edit',
      'collections:view', 'collections:create', 'collections:edit',
      'inventory:view', 'inventory:create', 'inventory:edit',
      'customers:view', 'customers:create', 'customers:edit',
      'orders:view', 'orders:create', 'orders:edit',
      'discounts:view', 'discounts:create', 'discounts:edit',
      'analytics:view',
      'media:view', 'media:create',
    ],
  },
  {
    name: 'Content Editor',
    description: 'Can draft, update, and publish pages, navigation menus, and media.',
    isSystem: true,
    permissions: [
      'dashboard:view',
      'pages:view', 'pages:create', 'pages:edit', 'pages:delete',
      'menus:view', 'menus:create', 'menus:edit',
      'media:view', 'media:create', 'media:edit', 'media:delete',
      'customizer:view',
    ],
  },
  {
    name: 'Designer',
    description: 'Can access Style Customizer, storefront styling, and media assets.',
    isSystem: true,
    permissions: [
      'dashboard:view',
      'customizer:view', 'customizer:edit',
      'media:view', 'media:create', 'media:edit', 'media:delete',
      'pages:view', 'pages:edit',
    ],
  },
  {
    name: 'Support Staff',
    description: 'Can view customer records and orders to assist customers, without edit or delete rights.',
    isSystem: true,
    permissions: [
      'dashboard:view',
      'products:view',
      'customers:view',
      'orders:view',
    ],
  },
];

async function seed() {
  console.log('Seeding RBAC permissions...');
  
  const permData = [];
  for (const mod of ADMIN_MODULES) {
    for (const action of mod.actions) {
      const code = `${mod.module}:${action}`;
      const actionName =
        action === 'view' ? 'View' :
        action === 'create' ? 'Create' :
        action === 'edit' ? 'Edit & Update' : 'Delete';
      const name = `${actionName} ${mod.name}`;

      permData.push({
        code,
        name,
        category: mod.category,
        description: `Allows staff to ${actionName.toLowerCase()} ${mod.name.toLowerCase()}`,
      });
    }
  }

  // Bulk create permissions
  await prisma.permission.createMany({
    data: permData,
    skipDuplicates: true,
  });

  const allPerms = await prisma.permission.findMany();
  const permMap = new Map(allPerms.map((p) => [p.code, p.id]));
  console.log(`Total permissions in DB: ${allPerms.length}`);

  for (const roleDef of SYSTEM_ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleDef.name },
      update: { description: roleDef.description, isSystem: true },
      create: { name: roleDef.name, description: roleDef.description, isSystem: true },
    });

    const targetPermIds = roleDef.all
      ? allPerms.map((p) => p.id)
      : (roleDef.permissions || []).map((code) => permMap.get(code)).filter(Boolean);

    const rolePermData = targetPermIds.map((pId) => ({
      roleId: role.id,
      permissionId: pId,
    }));

    await prisma.rolePermission.createMany({
      data: rolePermData,
      skipDuplicates: true,
    });

    console.log(`Role "${role.name}" configured with ${targetPermIds.length} permissions.`);
  }

  console.log('RBAC seed complete!');
  await prisma.$disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
