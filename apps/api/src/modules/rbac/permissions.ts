export const PERMISSIONS = {
  CATALOG_READ: 'catalog:read',
  CATALOG_WRITE: 'catalog:write',
  CATALOG_PUBLISH: 'catalog:publish',
  CATALOG_DELETE: 'catalog:delete',

  CUSTOMER_READ: 'customer:read',
  CUSTOMER_WRITE: 'customer:write',
  CUSTOMER_DELETE: 'customer:delete',
  CUSTOMER_IMPERSONATE: 'customer:impersonate',

  ORDER_READ: 'order:read',
  ORDER_READ_OWN: 'order:read_own',
  ORDER_WRITE: 'order:write',
  ORDER_FULFILL: 'order:fulfill',
  ORDER_REFUND: 'order:refund',
  ORDER_CANCEL: 'order:cancel',

  CART_READ_OWN: 'cart:read_own',
  CART_WRITE_OWN: 'cart:write_own',

  PAYMENT_READ: 'payment:read',
  PAYMENT_REFUND: 'payment:refund',

  INVENTORY_READ: 'inventory:read',
  INVENTORY_WRITE: 'inventory:write',
  INVENTORY_TRANSFER: 'inventory:transfer',

  CONTENT_READ: 'content:read',
  CONTENT_WRITE: 'content:write',
  CONTENT_PUBLISH: 'content:publish',

  REVIEW_READ: 'review:read',
  REVIEW_MODERATE: 'review:moderate',

  LOYALTY_READ: 'loyalty:read',
  LOYALTY_WRITE: 'loyalty:write',
  LOYALTY_ADJUST: 'loyalty:adjust',

  ANALYTICS_READ: 'analytics:read',
  ANALYTICS_EXPORT: 'analytics:export',

  ADMIN_READ: 'admin:read',
  ADMIN_WRITE: 'admin:write',
  ADMIN_INVITE: 'admin:invite',
  ADMIN_DELETE: 'admin:delete',

  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',

  AUDIT_READ: 'audit:read',
  AUDIT_EXPORT: 'audit:export',

  WEBHOOK_READ: 'webhook:read',
  WEBHOOK_WRITE: 'webhook:write',

  PROMO_READ: 'promo:read',
  PROMO_WRITE: 'promo:write',

  WISHLIST_READ_OWN: 'wishlist:read_own',
  WISHLIST_WRITE_OWN: 'wishlist:write_own',

  ADDRESS_READ_OWN: 'address:read_own',
  ADDRESS_WRITE_OWN: 'address:write_own',

  REVIEW_WRITE_OWN: 'review:write_own',

  PROFILE_READ_OWN: 'profile:read_own',
  PROFILE_WRITE_OWN: 'profile:write_own',
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export const ALL_PERMISSIONS = Object.values(PERMISSIONS)
