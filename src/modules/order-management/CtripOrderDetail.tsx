import React from 'react';
import KlookOrderDetail from './KlookOrderDetail';
import { getCtripOrderById, updateCtripOrder } from './klookOrderService';

const CtripOrderDetail: React.FC = () => (
  <KlookOrderDetail
    listPath="/order-management/api-orders/ctrip"
    listLabel="携程订单管理"
    getOrderById={getCtripOrderById}
    updateOrder={updateCtripOrder}
    enableFullLicenseEdit
    generateManagementOrderIdOnApprove
  />
);

export default CtripOrderDetail;
