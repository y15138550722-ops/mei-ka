const DAY = 86400000;

// Compare calendar dates in Beijing time, independent of the browser's time zone.
export function contractStatus(endDate, now = new Date()) {
  const end = /^\d{4}-\d{2}-\d{2}$/.test(endDate || '') ? Date.parse(endDate + 'T00:00:00Z') : NaN;
  if (!Number.isFinite(end) || new Date(end).toISOString().slice(0, 10) !== endDate) {
    return { tone: 'unknown', label: '待补充', days: null };
  }
  const today = new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
  const days = Math.round((end - Date.parse(today + 'T00:00:00Z')) / DAY);
  if (days <= 0) return { tone: 'expired', label: '合同到期', days };
  if (days <= 3) return { tone: 'danger', label: `距到期${days}天`, days };
  if (days <= 7) return { tone: 'warning', label: `距到期${days}天`, days };
  return { tone: 'normal', label: '正常', days };
}
