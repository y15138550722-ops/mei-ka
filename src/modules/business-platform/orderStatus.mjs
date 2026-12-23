export const orderStatuses = ['待审核', '制作中', '已发货', '已取消'];

// Group source workflow states for the aggregate page without changing source data.
const sourceStatuses = {
  '待审核': '待审核',
  '待制作': '制作中',
  '制作中': '制作中',
  '待发货': '制作中',
  '已发货': '已发货',
  '已完成': '已发货',
  '已取消': '已取消',
  '已退款': '已取消',
};

export function orderStatus(order) {
  return sourceStatuses[order.status] || order.status;
}
