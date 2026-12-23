import assert from 'node:assert/strict';
import test from 'node:test';
import type { Order } from '../src/shared/types/index.ts';
import { buildMaterialsIssueUpdate, hasOrderMaterialsIssue } from '../src/shared/utils/orderMaterials.ts';

const reviewer = { operator: '测试审核员', operatorAccount: 'test-reviewer' };
const timestamp = '2026-11-25 10:00:00';
const pendingOrder = (): Order => ({
  orderId: 'MATERIALS-TEST', status: 'pending_review',
  logs: [{ action: '订单创建', time: '2026-11-24 10:00:00', operator: '用户端' }],
} as Order);

test('要求补充材料必须填写原因，仅限待审核订单', () => {
  assert.throws(() => buildMaterialsIssueUpdate(pendingOrder(), '  ', reviewer, timestamp));
  assert.throws(() => buildMaterialsIssueUpdate(pendingOrder(), '字'.repeat(1001), reviewer, timestamp));
  for (const status of ['cancelled', 'pending_production', 'in_production', 'shipped', 'completed'] as const) {
    assert.throws(() => buildMaterialsIssueUpdate({ ...pendingOrder(), status }, '照片模糊', reviewer, timestamp));
  }
});

test('标记后保留待审核生命周期、保存补充要求并追加审核记录', () => {
  const order = pendingOrder();
  const updates = buildMaterialsIssueUpdate(order, '  请补充清晰的驾照背面照片  ', reviewer, timestamp);
  const nextOrder = { ...order, ...updates };
  assert.equal(nextOrder.status, 'pending_review');
  assert.equal(hasOrderMaterialsIssue(nextOrder), true);
  assert.equal(updates.materialsIssueReason, '请补充清晰的驾照背面照片');
  assert.equal(updates.materialsIssueMarkedAt, timestamp);
  assert.equal(order.logs.length, 1);
  assert.equal(nextOrder.logs.length, 2);
  assert.deepEqual(nextOrder.logs[1], { ...reviewer, time: timestamp, action: '资料有误，补充材料：请补充清晰的驾照背面照片' });
  assert.equal(hasOrderMaterialsIssue(JSON.parse(JSON.stringify(nextOrder))), true);
});

test('修改补充要求保留先前问题及操作记录', () => {
  const order = pendingOrder();
  const marked = { ...order, ...buildMaterialsIssueUpdate(order, '照片模糊', reviewer, timestamp) };
  const revised = { ...marked, ...buildMaterialsIssueUpdate(marked, '还需补充完整驾照反面', reviewer, '2026-11-25 11:00:00') };
  assert.equal(revised.logs.length, 3);
  assert.equal(revised.logs[1].action, '资料有误，补充材料：照片模糊');
  assert.equal(revised.logs[2].action, '修改补充要求：还需补充完整驾照反面');
});

test('兼容原有未填原因的标记，后续状态不显示待补充', () => {
  assert.equal(hasOrderMaterialsIssue({ ...pendingOrder(), materialsIssue: true }), true);
  assert.equal(hasOrderMaterialsIssue({ ...pendingOrder(), status: 'completed', materialsIssue: true }), false);
});
