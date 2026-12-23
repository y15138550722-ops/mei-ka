import React from 'react';
import KlookOrderManagement from './KlookOrderManagement';
import { getCtripOrders } from './klookOrderService';

const CtripOrderManagement: React.FC = () => (
  <KlookOrderManagement
    pageTitle="携程订单管理"
    listLabel="携程订单管理"
    listPath="/order-management/api-orders/ctrip"
    detailPathPrefix="/order-management/api-orders/ctrip"
    getOrders={getCtripOrders}
    csvFilePrefix="携程订单管理"
    targetProductName="驾照翻译国际认证件（小白本）"
  />
);

export default CtripOrderManagement;
