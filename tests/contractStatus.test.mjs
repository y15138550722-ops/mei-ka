import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contractStatus } from '../src/modules/business-platform/contractStatus.mjs';

test('合同按北京时间自然日区分正常、7天、3天、到期及过期', () => {
  const now = new Date('2026-12-14T06:00:00Z');
  for (const [end, tone, days] of [
    ['2026-12-22','normal',8], ['2026-12-21','warning',7],
    ['2026-12-18','warning',4], ['2026-12-17','danger',3],
    ['2026-12-15','danger',1], ['2026-12-14','expired',0],
    ['2026-12-13','expired',-1],
  ]) {
    const result = contractStatus(end, now);
    assert.equal(result.tone,tone);
    assert.equal(result.days,days);
    if (days <= 0) assert.equal(result.label,'合同到期');
  }
});

test('北京时间午夜切换、跨年及闰年日期计算正确', () => {
  assert.equal(contractStatus('2026-12-15',new Date('2026-12-14T15:59:59Z')).days,1);
  assert.equal(contractStatus('2026-12-15',new Date('2026-12-14T16:00:00Z')).tone,'expired');
  assert.equal(contractStatus('2027-01-02',new Date('2026-12-31T12:00:00Z')).days,2);
  assert.equal(contractStatus('2028-03-01',new Date('2028-02-28T12:00:00Z')).days,2);
});

test('缺失和无效日期不误报合同到期', () => {
  for (const date of ['',null,undefined,'2026-02-30','invalid']) {
    assert.equal(contractStatus(date).tone,'unknown');
    assert.equal(contractStatus(date).label,'待补充');
  }
});
