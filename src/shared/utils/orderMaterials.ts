import type { Order, OrderLog } from '../types';

type MaterialsReviewer = Pick<OrderLog, 'operator' | 'operatorAccount'>;

export const hasOrderMaterialsIssue = (order: Pick<Order, 'status' | 'materialsIssue'>) =>
  order.status === 'pending_review' && order.materialsIssue === true;

export const buildMaterialsIssueUpdate = (
  order: Order,
  reason: string,
  reviewer: MaterialsReviewer,
  timestamp: string,
): Partial<Order> => {
  if (order.status !== 'pending_review') throw new Error('仅待审核订单可以要求补充材料');
  const issueReason = reason.trim();
  if (!issueReason) throw new Error('请填写资料问题及需要补充的材料');
  if (issueReason.length > 1000) throw new Error('补充要求不能超过1000字');
  return {
    materialsIssue: true,
    materialsIssueReason: issueReason,
    materialsIssueMarkedAt: timestamp,
    updatedAt: timestamp,
    logs: [...order.logs, {
      ...reviewer,
      time: timestamp,
      action: `${hasOrderMaterialsIssue(order) ? '修改补充要求' : '资料有误，补充材料'}：${issueReason}`,
    }],
  };
};

