/**
 * Unified Permissions & Role-Based Access Control (RBAC) System
 *
 * Defines all granular modules and actions for Shopify-like staff permissions.
 */

export interface PermissionDefinition {
  code: string;
  name: string;
  category: string;
  action: 'view' | 'create' | 'edit' | 'delete';
  description?: string;
}

export interface ModulePermissionGroup {
  module: string;
  name: string;
  category: 'Core Operations' | 'Online Store' | 'Marketing & Analytics' | 'Store Settings';
  supportedActions: Array<'view' | 'create' | 'edit' | 'delete'>;
}

export const ADMIN_MODULES: ModulePermissionGroup[] = [
  {
    module: 'dashboard',
    name: 'Dashboard',
    category: 'Core Operations',
    supportedActions: ['view'],
  },
  {
    module: 'products',
    name: 'Products',
    category: 'Core Operations',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'collections',
    name: 'Collections',
    category: 'Core Operations',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'inventory',
    name: 'Inventory',
    category: 'Core Operations',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'customers',
    name: 'Customers',
    category: 'Core Operations',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'orders',
    name: 'Orders & Drafts',
    category: 'Core Operations',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'pages',
    name: 'Pages & Content',
    category: 'Online Store',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'menus',
    name: 'Navigation Menus',
    category: 'Online Store',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'filters',
    name: 'Storefront Filters',
    category: 'Online Store',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'media',
    name: 'Media Library',
    category: 'Online Store',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'customizer',
    name: 'Style Customizer',
    category: 'Online Store',
    supportedActions: ['view', 'edit'],
  },
  {
    module: 'discounts',
    name: 'Discounts & Coupons',
    category: 'Marketing & Analytics',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'analytics',
    name: 'Analytics & Reports',
    category: 'Marketing & Analytics',
    supportedActions: ['view'],
  },
  {
    module: 'shipping',
    name: 'Shipping & Delivery',
    category: 'Store Settings',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'payments',
    name: 'Payment Methods',
    category: 'Store Settings',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'checkout',
    name: 'Checkout Settings',
    category: 'Store Settings',
    supportedActions: ['view', 'edit'],
  },
  {
    module: 'staff',
    name: 'Staff Management',
    category: 'Store Settings',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'roles',
    name: 'Roles & Permissions',
    category: 'Store Settings',
    supportedActions: ['view', 'create', 'edit', 'delete'],
  },
  {
    module: 'settings',
    name: 'General Store Settings',
    category: 'Store Settings',
    supportedActions: ['view', 'edit'],
  },
  {
    module: 'audit_logs',
    name: 'Audit Logs',
    category: 'Store Settings',
    supportedActions: ['view'],
  },
];

// Generate comprehensive list of permission codes
export function getAllStandardPermissions(): PermissionDefinition[] {
  const perms: PermissionDefinition[] = [];

  for (const mod of ADMIN_MODULES) {
    for (const action of mod.supportedActions) {
      const actionName =
        action === 'view' ? 'View' :
        action === 'create' ? 'Create' :
        action === 'edit' ? 'Edit & Update' : 'Delete';

      perms.push({
        code: `${mod.module}:${action}`,
        name: `${actionName} ${mod.name}`,
        category: mod.category,
        action,
        description: `Allows staff to ${actionName.toLowerCase()} ${mod.name.toLowerCase()}.`,
      });
    }
  }

  return perms;
}

// System role definitions with preset permission lists
export interface SeedRoleDefinition {
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[]; // array of permission codes or '*' for all
}

export const SYSTEM_ROLES: SeedRoleDefinition[] = [
  {
    name: 'Owner',
    description: 'Permanent unrestricted access to all store operations, finances, settings, staff, and roles (Store Owner).',
    isSystem: true,
    permissions: ['*'],
  },
  {
    name: 'Administrator',
    description: 'Full store operations management across products, orders, customers, and content, excluding Owner controls.',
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
    description: 'Can draft, update, and publish pages, blog articles, navigation menus, and media.',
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
    description: 'Can access Style Customizer, design templates, and media assets.',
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

/**
 * Checks whether an admin user object has a specific store-level permission.
 * Store Owner (`Role.name === 'Owner'` or `StoreMember.role === 'OWNER'`) always has all store permissions.
 * Note: Platform `User.isSuperAdmin` does NOT bypass store-level RBAC.
 */
export function checkUserHasPermission(
  user: {
    memberRole?: string | null;
    role?: { name: string } | string;
    permissions?: string[];
  } | null,
  requiredPermission: string
): boolean {
  if (!user) return false;
  if (user.memberRole === 'OWNER') return true;
  const roleName = typeof user.role === 'string' ? user.role : user.role?.name;
  if (roleName === 'Owner' || roleName === 'Super Admin') return true;

  if (!user.permissions || !Array.isArray(user.permissions)) return false;
  if (user.permissions.includes('*')) return true;
  if (user.permissions.includes(requiredPermission)) return true;

  // Check wildcard module permission e.g. "products:*"
  const [moduleName] = requiredPermission.split(':');
  if (user.permissions.includes(`${moduleName}:*`)) return true;

  // Legacy compatibility mappings
  if (requiredPermission === 'products:view' && user.permissions.includes('products:read')) return true;
  if (requiredPermission === 'products:edit' && user.permissions.includes('products:write')) return true;
  if (requiredPermission === 'orders:view' && user.permissions.includes('orders:read')) return true;
  if (requiredPermission === 'orders:edit' && user.permissions.includes('orders:write')) return true;
  if (requiredPermission === 'customers:view' && user.permissions.includes('customers:read')) return true;
  if (requiredPermission === 'customers:edit' && user.permissions.includes('customers:write')) return true;
  if (requiredPermission === 'settings:edit' && user.permissions.includes('settings:manage')) return true;
  if (requiredPermission === 'staff:view' && user.permissions.includes('users:manage')) return true;
  if (requiredPermission === 'staff:edit' && user.permissions.includes('users:manage')) return true;

  return false;
}
