import React from 'react';
import type { Order } from '../types';
import { hasOrderMaterialsIssue } from '../utils/orderMaterials';
import './OrderMaterialsIssueTag.css';

const OrderMaterialsIssueTag: React.FC<{ order: Pick<Order, 'status' | 'materialsIssue' | 'materialsIssueReason'> }> = ({ order }) =>
  hasOrderMaterialsIssue(order)
    ? <span className="order-materials-issue-tag" title={order.materialsIssueReason || '资料有误，等待补充材料'}>待补充材料</span>
    : null;

export default OrderMaterialsIssueTag;
