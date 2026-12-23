import { beijingDay, businessOrderNumber, orderCreatedAt } from './orderPresentation.mjs';
import { orderTypes, orderType } from './orderTypes.mjs';
import { orderStatus } from './orderStatus.mjs';

const DAY_MS = 86_400_000;
const isoDay = ms => new Date(ms).toISOString().slice(0, 10);

export function previousPeriod(mode, range) {
  if (mode === 'all' || !range.start || !range.end || range.start > range.end) return null;
  const start = Date.parse(range.start + 'T00:00:00Z');
  const end = Date.parse(range.end + 'T00:00:00Z');
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (mode === 'month') {
    const current = new Date(start);
    return {
      start: isoDay(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 1, 1)),
      end: isoDay(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), 0)),
      label: '较上月',
    };
  }
  const duration = end - start + DAY_MS;
  return { start: isoDay(start - duration), end: isoDay(start - DAY_MS), label: mode === 'day' ? '较昨日' : mode === 'week' ? '较上周' : '较上一周期' };
}

export function ordersInPeriod(orders, range) {
  return orders.filter(order => {
    if (!orderTypes.includes(orderType(order))) return false;
    const day = beijingDay(orderCreatedAt(order));
    return (!range.start || day && day >= range.start) && (!range.end || day && day <= range.end);
  });
}

export function filterOverviewOrders(orders, filters) {
  return ordersInPeriod(orders, filters).filter(order =>
    (!filters.q || businessOrderNumber(order).toLowerCase().includes(filters.q.trim().toLowerCase())) &&
    (!filters.orderType || orderType(order) === filters.orderType) &&
    (!filters.platform || order.sourcePlatform === filters.platform) &&
    (!filters.product || order.product === filters.product) &&
    (!filters.status || orderStatus(order) === filters.status) &&
    (!filters.client || order.clientId === filters.client) &&
    (!filters.partner || (filters.partner === 'unattributed' ? !order.partnerId : order.partnerId === filters.partner))
  );
}

export function overviewTotals(orders) {
  return {
    added: orders.length,
    pending: orders.filter(order => orderStatus(order) === '待审核').length,
    producing: orders.filter(order => orderStatus(order) === '制作中').length,
    shipped: orders.filter(order => orderStatus(order) === '已发货').length,
    amount: orders.reduce((cents, order) => {
      const value = Number(order.amount);
      return cents + (Number.isFinite(value) ? Math.round(value * 100) : 0);
    }, 0) / 100,
  };
}

export function metricChange(current, previous, hasPreviousOrders) {
  if (!hasPreviousOrders) return { text: '无上期数据', direction: 'unavailable' };
  if (previous === 0) return current === 0
    ? { text: '持平 0.0%', direction: 'flat' }
    : { text: '上期为 0', direction: 'unavailable' };
  const rate = (current - previous) / previous * 100;
  return rate === 0
    ? { text: '持平 0.0%', direction: 'flat' }
    : { text: `${rate > 0 ? '↑ +' : '↓ '}${rate.toFixed(1)}%`, direction: rate > 0 ? 'up' : 'down' };
}
