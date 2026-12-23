import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import MainLayout from './shared/layouts/MainLayout';
import { getStoredAuthSession, logoutAuthSession, type AuthSession } from './shared/utils/auth';

const Dashboard = lazy(() => import('./modules/dashboard/Dashboard'));
const BusinessPlatformPage = lazy(() => import('./modules/business-platform/BusinessPlatformPage'));
const SalesReportPage = lazy(() => import('./modules/data-center/SalesReportPage'));
const OrderList = lazy(() => import('./modules/order-management/OrderList'));
const EntryOrderManagement = lazy(() => import('./modules/order-management/EntryOrderManagement'));
const CtripOrderManagement = lazy(() => import('./modules/order-management/CtripOrderManagement'));
const CtripOrderDetail = lazy(() => import('./modules/order-management/CtripOrderDetail'));
const CountryConfigPage = lazy(() => import('./modules/country-config/CountryConfigPage'));
const ReferenceAdminPages = () => import('./modules/reference-pages/ReferenceAdminPages');
const ProductGalleryPage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.ProductGalleryPage })));
const NotaryOfficeManagementPage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.NotaryOfficeManagementPage })));
const AttachmentCategoryManagementPage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.AttachmentCategoryManagementPage })));
const UserLevelManagementPage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.UserLevelManagementPage })));
const PermissionManagementPage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.PermissionManagementPage })));
const AdminAccountManagementPage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.AdminAccountManagementPage })));
const RechargeReportPage = lazy(() => import('./modules/data-center/ReferenceReports').then((module) => ({ default: module.RechargeReportPage })));
const OpenRequestLogPage = lazy(() => import('./modules/data-center/ReferenceReports').then((module) => ({ default: module.OpenRequestLogPage })));
const CtripCancelRatePage = lazy(() => import('./modules/data-center/ReferenceReports').then((module) => ({ default: module.CtripCancelRatePage })));
const NotaryTemplatePage = lazy(() => ReferenceAdminPages().then((module) => ({ default: module.NotaryTemplatePage })));
const NotaryAttachmentRulesPage = lazy(() => import('./modules/reference-pages/NotaryAttachmentRulesPage'));
const IdpOrderList = lazy(() => import('./modules/order-management/IdpOrderList'));
const DomesticLicenseOrderManagement = lazy(() => import('./modules/order-management/DomesticLicenseOrderManagement'));
const IddTemplatePreview = lazy(() => import('./modules/order-management/IddTemplatePreview'));
const OrderDetail = lazy(() => import('./modules/order-management/OrderDetail'));
const NotaryOrderManagementList = lazy(() => import('./modules/order-management/NotaryOrderManagementList'));
const NewNotaryOrderManagementList = lazy(() => import('./modules/order-management/NewNotaryOrderManagementList'));
const HongKongNotaryOrderManagement = lazy(() => import('./modules/order-management/HongKongNotaryOrderManagement'));
const NotaryOrderManagementPreview = lazy(() => import('./modules/order-management/NotaryOrderManagementPreview'));
const NotaryItineraryExport = lazy(() => import('./modules/order-management/NotaryItineraryExport'));
const ExternalNotaryOrderManagement = lazy(() => import('./modules/order-management/ExternalNotaryOrderManagement'));
const ExternalNotaryOrderCreate = lazy(() => import('./modules/order-management/ExternalNotaryOrderCreate'));
const KlookOrderManagement = lazy(() => import('./modules/order-management/KlookOrderManagement'));
const KlookOrderDetail = lazy(() => import('./modules/order-management/KlookOrderDetail'));
const HelloOrderManagement = lazy(() => import('./modules/order-management/HelloOrderManagement'));
const HelloOrderDetail = lazy(() => import('./modules/order-management/HelloOrderDetail'));
const ProductList = lazy(() => import('./modules/product-management/ProductList'));
const ProductForm = lazy(() => import('./modules/product-management/ProductForm'));
const ProductProcessTypeManagement = lazy(() => import('./modules/product-management/ProductProcessTypeManagement'));
const FilePreviewCenter = lazy(() => import('./modules/file-preview/FilePreviewCenter'));
const NotaryOrderList = lazy(() => import('./modules/notary-office/NotaryOrderList'));
const NotaryOrderPreview = lazy(() => import('./modules/notary-office/NotaryOrderPreview'));
const AgentSystemPage = lazy(() => import('./modules/agent-system/AgentSystemPage'));
const LicenseOfficerLayout = lazy(() => import('./modules/license-officer/LicenseOfficerLayout'));
const ChineseTranslationOrders = lazy(() => import('./modules/license-officer/ChineseTranslationOrders'));
const CtripStandardTranslationPage = lazy(() => import('./modules/license-officer/CtripStandardTranslationPage'));
const CtripStandardPlaceholderPage = lazy(() => import('./modules/license-officer/CtripStandardPlaceholderPage'));
const DomesticLicenseTranslationEditor = lazy(() => import('./modules/license-officer/DomesticLicenseTranslationEditor'));
const UserListPage = lazy(() => import('./modules/license-officer/UserListPage'));
const AdminUserListPage = lazy(() => import('./modules/user-management/AdminUserListPage'));
const AdminUserCreatePage = lazy(() => import('./modules/user-management/AdminUserCreatePage'));
const ReportListPage = lazy(() => import('./modules/license-officer/ReportListPage'));
const ProductionHomePage = lazy(() => import('./modules/license-officer/ProductionPortalPages').then((module) => ({ default: module.ProductionHomePage })));
const ProductionLoginPreviewPage = lazy(() => import('./modules/license-officer/ProductionPortalPages').then((module) => ({ default: module.ProductionLoginPreviewPage })));
const ProductionQueryPage = lazy(() => import('./modules/license-officer/ProductionPortalPages').then((module) => ({ default: module.ProductionQueryPage })));
const LoginPage = lazy(() => import('./modules/auth/LoginPage'));

interface ProtectedLayoutProps {
  currentUser: AuthSession | null;
  onLogout: () => void;
}

const ProtectedLayout: React.FC<ProtectedLayoutProps> = ({ currentUser, onLogout }) => {
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <MainLayout currentUser={currentUser} onLogout={onLogout}>
      <Outlet />
    </MainLayout>
  );
};

interface ProtectedSystemPageProps {
  currentUser: AuthSession | null;
}

const ProtectedSystemPage: React.FC<ProtectedSystemPageProps> = ({ currentUser }) => {
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <AgentSystemPage />;
};

interface ProtectedLicenseOfficerLayoutProps {
  currentUser: AuthSession | null;
  onLogout: () => void;
}

const ProtectedLicenseOfficerLayout: React.FC<ProtectedLicenseOfficerLayoutProps> = ({ currentUser, onLogout }) => {
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <LicenseOfficerLayout currentUser={currentUser} onLogout={onLogout}>
      <Outlet />
    </LicenseOfficerLayout>
  );
};

const LARGE_LOCAL_DATA_STORAGE_KEYS = [
  'meika-products',
  'meika-products-next-id',
  'meika-orders',
  'meika-order-data-version',
  'meika-notary-office-orders',
  'meika-notary-office-orders-version',
  'meika-klook-orders',
  'meika-ctrip-orders',
  'meika-hello-orders',
  'meika-country-config-v2',
  'meika-product-gallery',
  'meika-notary-offices-config',
  'meika-attachment-categories',
  'meika-user-levels',
  'meika-permissions',
  'meika-notary-attachment-rules',
];

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<AuthSession | null>(() => getStoredAuthSession());

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('clearLocalData') !== '1') {
      return;
    }

    LARGE_LOCAL_DATA_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`);
    window.location.reload();
  }, []);

  const handleLogin = (session: AuthSession) => {
    setCurrentUser(session);
  };

  const handleLogout = () => {
    logoutAuthSession();
    setCurrentUser(null);
  };

  return (
    <Suspense fallback={<div className="app-main">加载中...</div>}>
      <Routes>
        <Route
          path="/login"
          element={
            currentUser ? <Navigate to="/" replace /> : <LoginPage onLogin={handleLogin} />
          }
        />

        <Route path="/agent-system" element={<ProtectedSystemPage currentUser={currentUser} />} />

        <Route element={<ProtectedLicenseOfficerLayout currentUser={currentUser} onLogout={handleLogout} />}>
          <Route
            path="/license-officer"
            element={<Navigate to="/license-officer/pages/login" replace />}
          />
          <Route path="/license-officer/orders/chinese-translation" element={<ChineseTranslationOrders />} />
          <Route path="/license-officer/orders/chinese-translation/docx/:orderId" element={<DomesticLicenseTranslationEditor />} />
          <Route
            path="/license-officer/ctrip-standard/api-standard-translation"
            element={<CtripStandardTranslationPage />}
          />
          <Route
            path="/license-officer/ctrip-standard/standard-translation-excel-import"
            element={<CtripStandardPlaceholderPage title="标准翻译件excl导入" />}
          />
          <Route
            path="/license-officer/ctrip-standard/vip-standard-translation"
            element={<CtripStandardPlaceholderPage title="大客户标准翻译件" />}
          />
          <Route path="/license-officer/pages/login" element={<ProductionLoginPreviewPage />} />
          <Route path="/license-officer/pages/home" element={<ProductionHomePage />} />
          <Route path="/license-officer/reports/list" element={<ReportListPage />} />
          <Route path="/license-officer/users/list" element={<UserListPage />} />
          <Route path="/license-officer/channel-standard/query" element={<ProductionQueryPage />} />
        </Route>

        <Route element={<ProtectedLayout currentUser={currentUser} onLogout={handleLogout} />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/business-platform" element={<Navigate to="/business-platform/dashboard" replace />} />
          <Route path="/business-platform/customers/:clientId/orders" element={<BusinessPlatformPage />} />
          <Route path="/business-platform/:page" element={<BusinessPlatformPage />} />
          <Route path="/users" element={<Navigate to="/users/user-list" replace />} />
          <Route path="/users/user-list" element={<AdminUserListPage />} />
          <Route path="/users/admins" element={<AdminAccountManagementPage />} />
          <Route path="/users/permissions" element={<PermissionManagementPage />} />
          <Route path="/users/levels" element={<UserLevelManagementPage />} />
          <Route path="/users/user-list/add" element={<AdminUserCreatePage />} />
          <Route path="/users/user-list/:id/pricing" element={<AdminUserCreatePage />} />
          <Route path="/data-center" element={<Navigate to="/data-center/sales-report" replace />} />
          <Route path="/data-center/sales-report" element={<SalesReportPage />} />
          <Route path="/data-center/recharge-report" element={<RechargeReportPage />} />
          <Route path="/data-center/open-request-log" element={<OpenRequestLogPage />} />
          <Route path="/data-center/ctrip-cancel-rate" element={<CtripCancelRatePage />} />
          <Route path="/orders" element={<OrderList />} />
          <Route path="/order-management/entry-orders" element={<EntryOrderManagement />} />
          <Route path="/order-management/api-orders/ctrip" element={<CtripOrderManagement />} />
          <Route path="/order-management/api-orders/ctrip/:id" element={<CtripOrderDetail />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/order-management/domestic-license-orders" element={<DomesticLicenseOrderManagement />} />
          <Route path="/order-management/domestic-license-orders/:id" element={<OrderDetail />} />
          <Route path="/order-management/idp-orders" element={<IdpOrderList />} />
          <Route path="/order-management/idp-orders/:id" element={<OrderDetail />} />
          <Route path="/order-management/idp-orders/:id/templates" element={<IddTemplatePreview />} />
          <Route path="/order-management/notary-orders" element={<NotaryOrderManagementList />} />
          <Route path="/order-management/notary-orders-new" element={<NewNotaryOrderManagementList />} />
          <Route path="/order-management/notary-orders-new/:id/preview" element={<NotaryOrderManagementPreview />} />
          <Route path="/order-management/notary-orders-new/:id/itinerary-export" element={<NotaryItineraryExport />} />
          <Route path="/order-management/hong-kong-notary-orders" element={<HongKongNotaryOrderManagement />} />
          <Route path="/order-management/hong-kong-notary-orders/:id" element={<OrderDetail />} />
          <Route path="/order-management/notary-orders/:id/preview" element={<NotaryOrderManagementPreview />} />
          <Route path="/order-management/notary-orders/:id/itinerary-export" element={<NotaryItineraryExport />} />
          <Route path="/order-management/external-notary-orders" element={<ExternalNotaryOrderManagement />} />
          <Route path="/order-management/external-notary-orders/new" element={<ExternalNotaryOrderCreate />} />
          <Route path="/order-management/api-orders" element={<Navigate to="/order-management/api-orders/klook" replace />} />
          <Route path="/order-management/api-orders/klook" element={<KlookOrderManagement />} />
          <Route
            path="/order-management/api-orders/klook/:id"
            element={<KlookOrderDetail enableFullLicenseEdit generateManagementOrderIdOnApprove />}
          />
          <Route path="/order-management/api-orders/hello" element={<HelloOrderManagement />} />
          <Route path="/order-management/api-orders/hello/:id" element={<HelloOrderDetail />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/products/new" element={<ProductForm />} />
          <Route path="/products/:id/edit" element={<ProductForm />} />
          <Route path="/products/:id/process-types" element={<ProductProcessTypeManagement />} />
          <Route path="/products/notary-template" element={<NotaryTemplatePage />} />
          <Route path="/products/gallery" element={<ProductGalleryPage />} />
          <Route path="/products/notary-offices" element={<NotaryOfficeManagementPage />} />
          <Route path="/products/attachment-categories" element={<AttachmentCategoryManagementPage />} />
          <Route path="/products/notary-attachments" element={<NotaryAttachmentRulesPage />} />
          <Route path="/country-config" element={<CountryConfigPage />} />
          <Route path="/file-preview" element={<FilePreviewCenter />} />
          <Route path="/notary/orders" element={<NotaryOrderList />} />
          <Route path="/notary/orders/:id/preview" element={<NotaryOrderPreview />} />
        </Route>

        <Route path="*" element={<Navigate to={currentUser ? '/' : '/login'} replace />} />
      </Routes>
    </Suspense>
  );
};

export default App;
