export function supplierCooperationStatus(supplier) {
  const states = {'合作中': 'active', '暂停合作': 'pending', '已终止': 'expired'};
  const tone = states[supplier.cooperationStatus];
  return tone ? [supplier.cooperationStatus, tone] : ['待设置', 'muted'];
}
