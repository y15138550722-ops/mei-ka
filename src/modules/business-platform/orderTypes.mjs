export const translationOrderTypes = ['小白本订单', '宣誓订单'];
export const orderTypes = [...translationOrderTypes, '公证订单', '香港公证件订单', 'IDP订单', '换国内驾照翻译件订单', '入境卡订单'];

function translationType(order) {
  const subtype = value => {
    if (/小白本|small[\s_-]*book/i.test(value)) return '小白本订单';
    if (/宣誓|sworn|certified[\s_-]*translation|\b(?:NAATI|NZTA|ATIO)\b|认证/i.test(value)) return '宣誓订单';
    return null;
  };
  return subtype(order.orderType || '') || subtype(order.productCategory || '') ||
    subtype(order.product || '') || '小白本订单';
}

export function orderType(order) {
  const source = [order.sourcePlatform, order.channel, order.customer, order.clientId].filter(Boolean).join(' ');
  if (/klook|ctrip|携程/i.test(source)) return translationType(order);

  // Hong Kong notary products can carry the legacy generic notary type.
  // Recognize them before the generic notary rule so the two tabs stay exclusive.
  const hongKongNames = [order.orderType, order.product].filter(Boolean).join(' ');
  const identifiers = [order.businessOrderNo, order.orderNo, order.orderNumber, order.orderId, order.id];
  if (/香港.*公[证證]|hong[\s-]*kong.*notar|hong-kong-notary/i.test(hongKongNames) ||
      order.productCategory === 'local_language_notary' ||
      identifiers.some(value => /^XGGZ\d+$/i.test(value || ''))) return '香港公证件订单';

  const classify = value => {
    if (/换国内驾照|国内驾照翻译|陪同换证/.test(value)) return '换国内驾照翻译件订单';
    if (/入境/.test(value)) return '入境卡订单';
    if (/公证|海牙/.test(value)) return '公证订单';
    if (/IDD|IDP/i.test(value)) return 'IDP订单';
    if (/小白本|宣誓|翻译|认证|small[\s_-]*book|sworn|\b(?:NAATI|NZTA|ATIO)\b/i.test(value)) return translationType(order);
    return null;
  };

  return classify(order.orderType || '') || classify(order.product || '') ||
    (order.productCategory === 'domestic_license' ? '换国内驾照翻译件订单' : null) ||
    (['translation', 'smallbook', 'small_book', 'sworn', 'sworn_translation', 'certified_translation'].includes(order.productCategory) ? translationType(order) : '未分类');
}
