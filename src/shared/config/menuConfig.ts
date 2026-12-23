import type { SidebarMenuIconName } from '../components/icons/SidebarMenuIcon';

// ============================================
// Menu Configuration
// ============================================

export interface MenuItem {
  key: string;
  labelKey: string;
  icon: SidebarMenuIconName;
  path?: string;
  children?: MenuItem[];
}

export const menuConfig: MenuItem[] = [
  {
    key: 'dashboard',
    labelKey: 'menu.dashboard',
    icon: 'dashboard',
    path: '/',
  },
  {
    key: 'business-platform',
    labelKey: 'menu.businessPlatform',
    icon: 'dashboard',
    children: [
      { key: 'platform-dashboard', labelKey: 'menu.platformOverview', icon: 'dashboard', path: '/business-platform/dashboard' },
      { key: 'platform-orders', labelKey: 'menu.platformOrders', icon: 'orders', path: '/business-platform/orders' },
      { key: 'platform-customers', labelKey: 'menu.platformCustomers', icon: 'users', path: '/business-platform/customers' },
      { key: 'platform-suppliers', labelKey: 'menu.platformSuppliers', icon: 'users', path: '/business-platform/suppliers' },
      { key: 'platform-analytics', labelKey: 'menu.platformAnalytics', icon: 'reports', path: '/business-platform/analytics' },
      { key: 'platform-tracking', labelKey: 'menu.platformTracking', icon: 'reports', path: '/business-platform/tracking' },
      { key: 'platform-finance', labelKey: 'menu.platformFinance', icon: 'reports', path: '/business-platform/finance' },
    ],
  },
  {
    key: 'order-management',
    labelKey: 'menu.orderManagement',
    icon: 'orders',
    children: [
      {
        key: 'order-entry-order-management',
        labelKey: 'menu.entryOrderManagement',
        icon: 'orders',
        path: '/order-management/entry-orders',
      },
      {
        key: 'order-list',
        labelKey: 'menu.orderList',
        icon: 'translation',
        path: '/orders',
      },
      {
        key: 'order-notary-order-management',
        labelKey: 'menu.notaryOrderManagement',
        icon: 'notary',
        path: '/order-management/notary-orders',
      },
      {
        key: 'order-notary-order-management-new',
        labelKey: 'menu.notaryOrderManagementNew',
        icon: 'notary',
        path: '/order-management/notary-orders-new',
      },
      {
        key: 'order-idp-order-management',
        labelKey: 'menu.idpOrderManagement',
        icon: 'idp',
        path: '/order-management/idp-orders',
      },
      {
        key: 'order-api-order-management',
        labelKey: 'menu.apiOrderManagement',
        icon: 'api',
        children: [
          {
            key: 'order-klook-order-management',
            labelKey: 'menu.klookOrderManagement',
            icon: 'klook',
            path: '/order-management/api-orders/klook',
          },
          {
            key: 'order-ctrip-order-management',
            labelKey: 'menu.ctripOrderManagement',
            icon: 'api',
            path: '/order-management/api-orders/ctrip',
          },
        ],
      },
      {
        key: 'order-domestic-license-order-management',
        labelKey: 'menu.domesticLicenseOrderManagement',
        icon: 'license',
        path: '/order-management/domestic-license-orders',
      },
    ],
  },
  {
    key: 'product-management',
    labelKey: 'menu.productManagement',
    icon: 'products',
    children: [
      {
        key: 'product-list',
        labelKey: 'menu.productList',
        icon: 'products',
        path: '/products',
      },
      { key: 'notary-template', labelKey: 'menu.notaryTemplate', icon: 'notary', path: '/products/notary-template' },
      { key: 'product-gallery', labelKey: 'menu.productGallery', icon: 'products', path: '/products/gallery' },
      { key: 'notary-office-management', labelKey: 'menu.notaryOfficeManagement', icon: 'notary', path: '/products/notary-offices' },
      { key: 'attachment-category-management', labelKey: 'menu.attachmentCategoryManagement', icon: 'file-preview', path: '/products/attachment-categories' },
      { key: 'notary-attachment-config', labelKey: 'menu.notaryAttachmentConfig', icon: 'file-preview', path: '/products/notary-attachments' },
    ],
  },
  {
    key: 'user-management',
    labelKey: 'menu.userManagement',
    icon: 'users',
    children: [
      {
        key: 'admin-list', labelKey: 'menu.adminList', icon: 'users', path: '/users/admins',
      },
      { key: 'permission-management', labelKey: 'menu.permissionManagement', icon: 'users', path: '/users/permissions' },
      {
        key: 'user-list',
        labelKey: 'menu.userList',
        icon: 'users',
        path: '/users/user-list',
      },
      { key: 'user-levels', labelKey: 'menu.userLevels', icon: 'users', path: '/users/levels' },
    ],
  },
  {
    key: 'data-center',
    labelKey: 'menu.dataCenter',
    icon: 'reports',
    children: [
      {
        key: 'sales-report',
        labelKey: 'menu.salesReport',
        icon: 'reports',
        path: '/data-center/sales-report',
      },
      { key: 'recharge-report', labelKey: 'menu.rechargeReport', icon: 'reports', path: '/data-center/recharge-report' },
      { key: 'open-request-log', labelKey: 'menu.openRequestLog', icon: 'reports', path: '/data-center/open-request-log' },
      { key: 'ctrip-cancel-rate', labelKey: 'menu.ctripCancelRate', icon: 'reports', path: '/data-center/ctrip-cancel-rate' },
    ],
  },
  {
    key: 'country-config',
    labelKey: 'menu.countryConfig',
    icon: 'reports',
    children: [{ key: 'country-config-list', labelKey: 'menu.countryConfig', icon: 'reports', path: '/country-config' }],
  },
  {
    key: 'notary-office',
    labelKey: 'menu.notaryOffice',
    icon: 'notary',
    children: [
      {
        key: 'notary-order-list',
        labelKey: 'menu.notaryOrderList',
        icon: 'notary',
        path: '/notary/orders',
      },
    ],
  },
];
