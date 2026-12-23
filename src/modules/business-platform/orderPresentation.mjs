import { orderType, translationOrderTypes } from './orderTypes.mjs';

const prefixes = { '小白本订单': 'mk', '宣誓订单': 'mk', '公证订单': 'GZ', '香港公证件订单': 'XGGZ', 'IDP订单': 'IDP', '换国内驾照翻译件订单': 'HZ', '入境卡订单': 'EC' };
export function businessOrderNumber(order) {
  const prefix = prefixes[orderType(order)];
  if (!prefix) return '';
  const pattern = new RegExp(`^${prefix}\\d+$`, 'i');
  for (const value of [order.businessOrderNo, order.orderNo, order.orderNumber, order.orderId, order.id]) {
    if (value && pattern.test(value)) return prefix + String(value).slice(prefix.length);
  }
  // Demo records have no business number in their source snapshot. Keep a
  // deterministic display number without changing IDs used for reconciliation.
  if (order.demo && /^DEMO\d+$/.test(order.id || '')) return prefix + order.id.slice(4);
  return '';
}

export function timestamp(value) {
  if (!value) return '';
  const text = String(value).trim();
  const zoned = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/.test(text)
    ? text.length === 10 ? `${text}T00:00:00+08:00` : text.replace(' ', 'T') + '+08:00'
    : text;
  const ms = Date.parse(zoned);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
}
export function beijingDay(value) {
  const time = timestamp(value);
  return time ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date(time)) : '';
}

const stages = [
  { code: 'created', label: '创建订单', fields: ['createdAt', 'createdTime', 'orderTime'], codes: ['created', 'order_created', 'create_order'], match: /^(创建订单|订单创建|提交订单|订单提交)(?:$|[；;：:，,\s])/ },
  { code: 'approved', label: '审核通过', fields: ['approvedAt', 'auditPassedAt'], codes: ['approved', 'audit_passed', 'review_approved'], match: /^(审核通过|订单审核通过)(?:$|[；;：:，,\s])/ },
  { code: 'shipped', label: '已发货', fields: ['shippedAt', 'dispatchedAt'], codes: ['shipped', 'order_shipped'], match: /^(已发货|订单发货)(?:$|[；;：:，,\s])/ },
  { code: 'cancelled', label: '订单取消', fields: ['cancelledAt', 'canceledAt'], codes: ['cancelled', 'canceled', 'order_cancelled'], match: /^(订单取消|取消订单|订单已取消)(?:$|[；;：:，,\s])/ },
];
export function orderMilestones(order) {
  return stages.map(stage => {
    const records = [];
    for (const field of stage.fields) {
      const time = timestamp(order[field]);
      if (time) { records.push({ time, actor: '', message: stage.label }); break; }
    }
    for (const event of [...(order.events || []), ...(order.history || [])]) {
      if (event.orderId && event.orderId !== order.id && event.orderId !== businessOrderNumber(order)) continue;
      const legacyTranslation = /^(翻译|翻译订单|翻译订单管理)$/.test(event.orderType || '') && translationOrderTypes.includes(orderType(order));
      if (event.orderType && !legacyTranslation && orderType({ orderType: event.orderType }) !== orderType(order)) continue;
      const time = timestamp(event.time || event.createdAt || event.timestamp);
      const code = event.code || event.eventType || event.type;
      if (time && (stage.codes.includes(code) || stage.match.test(event.message || event.name || ''))) {
        if (!records.some(record => record.time === time)) records.push({ time, actor: event.actor || '', message: event.message || stage.label });
      }
    }
    records.sort((a, b) => a.time.localeCompare(b.time));
    return { code: stage.code, label: stage.label, records };
  });
}
export function orderCreatedAt(order) {
  return orderMilestones(order)[0].records[0]?.time || '';
}
export function dateRange(mode, now = new Date()) {
  const today = beijingDay(now.toISOString());
  const current = new Date(today + 'T00:00:00Z');
  const iso = date => date.toISOString().slice(0, 10);
  if (mode === 'day') return { start: today, end: today };
  if (mode === 'week') {
    current.setUTCDate(current.getUTCDate() - (current.getUTCDay() + 6) % 7);
    const start = iso(current);
    current.setUTCDate(current.getUTCDate() + 6);
    return { start, end: iso(current) };
  }
  if (mode === 'month') return { start: `${today.slice(0, 7)}-01`, end: iso(new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 0))) };
  return { start: '', end: '' };
}
