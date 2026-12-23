import referenceProducts from './data/referenceProducts.json';
import type {
  AgentLevel,
  Channel,
  DomesticLicenseInfo,
  Order,
  OrderStatus,
  ProcessType,
  PushTimeliness,
  Product,
  ProductCategory,
  ProductProcessType,
  PriceTier,
  PricingAgentLevel,
} from '../shared/types';
import {
  BUILT_IN_PROCESS_TYPE_KEYS,
  DEFAULT_STANDARD_PROCESS_TYPE_KEYS,
  getDefaultProcessTypeKeysForProduct,
  getProcessTypeTone,
  isDefaultProcessTypeProfileProduct,
} from '../shared/utils/productProcessType';
import { formatBeijingTimestamp } from '../shared/utils/dateTime';
import { migrateDomesticLicenseOrderImages, saveDomesticLicenseImages } from '../shared/utils/localImageStore';
import { buildSmallbookDemoOrders } from './smallbookDemoOrders';

const PRODUCT_STORAGE_KEY = 'meika-products';
const REFERENCE_CATALOG_VERSION_KEY = 'meika-reference-products-2026-11-30-v1';
const PRODUCT_PRICING_LEVELS: PricingAgentLevel[] = ['l1', 'l2', 'l3', 'self', 'l4', 'ctrip'];
const PRODUCT_NEXT_ID_STORAGE_KEY = 'meika-products-next-id';
const PRODUCT_PROCESS_TYPES_REMOVAL_VERSION_STORAGE_KEY = 'meika-product-process-types-removal-v1';
const ORDER_STORAGE_KEY = 'meika-orders';
const ORDER_DATA_VERSION_STORAGE_KEY = 'meika-order-data-version';
export const ORDER_DATA_CHANGED_EVENT = 'meika-orders-changed';
const ORDER_DATA_VERSION = 'domestic-license-order-management-seed-v6-notary-orders';
const REMOVED_ORDER_IDS = new Set(['MK2600057', 'MK2600061']);
const FORCE_VATICAN_USE_COUNTRY_ORDER_ID = 'MK2600082';

const NAMES = ['张伟', '王芳', '李明', '赵丽', '孙强', '周杰', '吴秀英', '郑敏', '陈浩', '钱亮', '刘洋', '黄磊', '何欣', '马丽', '朱俊', '林静', '徐峰', '高蕾', '谢宇', '韩雪'];
const PASSPORTS = ['E12345678', 'G98765432', 'E55667788', 'G11223344', 'E99887766', 'G44556677', 'E33221100', 'G77889900', 'E66554433', 'G22113344'];
const PHONES = ['13800138001', '13912345678', '15011112222', '18699998888', '13566667777', '17700001111', '15233334444', '18655556666', '13877778888', '13288889999'];
const ADDRESSES = [
  '北京市朝阳区建国路 88 号 SOHO 现代城',
  '上海市浦东新区陆家嘴环路 1000 号',
  '广州市天河区天河路 385 号太古汇',
  '深圳市南山区深南大道 9966 号',
  '杭州市西湖区文三路 478 号',
  '成都市锦江区红星路三段 99 号',
  '南京市鼓楼区中山路 18 号',
  '武汉市江岸区解放大道 688 号',
];

const STATUSES: OrderStatus[] = ['pending_review', 'pending_production', 'in_production', 'shipped', 'completed', 'cancelled'];
const PROCESS_TYPES: ProcessType[] = ['normal', 'priority', 'urgent'];
const PUSH_TIMELINESS_OPTIONS: PushTimeliness[] = ['instant', 'within_2h', 'same_day', 'next_day'];
const CHANNELS: Channel[] = ['ctrip', 'fliggy', 'private', 'offline'];
const AGENT_LEVELS: AgentLevel[] = ['self', 'l1', 'l2', 'l3'];
const DOMESTIC_EXCHANGE_LOCATIONS = [
  { province: '广东', city: '深圳' },
  { province: '浙江', city: '杭州' },
  { province: '上海', city: '上海' },
  { province: '北京', city: '北京' },
] as const;
const DOMESTIC_FOREIGN_LICENSE_LOCATIONS = [
  { country: '美国', city: '加利福尼亚州' },
  { country: '加拿大', city: '安大略省' },
  { country: '澳大利亚', city: '新南威尔士州' },
  { country: '英国', city: '伦敦' },
] as const;
const PRODUCT_CATEGORIES: ProductCategory[] = [
  'translation',
  'notary',
  'local_language_notary',
  'idp',
  'domestic_license',
];
const EXTRA_IDP_PENDING_ORDER_COUNT = 5;
const SMALLBOOK_PENDING_REVIEW_ORDER_COUNT = 3;
const SMALLBOOK_PRODUCT_TITLE = '驾照翻译国际认证件（小白本）';
const NOTARY_PENDING_REVIEW_ORDER_COUNT = 0;
const NOTARY_MANAGEMENT_SEED_ORDER_COUNT = 10;
const DOMESTIC_LICENSE_PRODUCT_TITLE = '换国内驾照翻译件';
const DOMESTIC_LICENSE_COMPANION_PRODUCT_TITLE = '陪同换证';
const HONG_KONG_NOTARY_PRODUCT_TITLE = '香港当地语言公证件';
const HONG_KONG_NOTARY_ORDER_ID = 'XGGZ00000001';
const LEGACY_HONG_KONG_NOTARY_ORDER_ID = 'MK2691001';
const DOMESTIC_LICENSE_FRONT_ASSET = '/domestic-license-template/front.png';
const DOMESTIC_LICENSE_BACK_ASSET = '/domestic-license-template/back.png';
const DOMESTIC_LICENSE_PASSPORT_ASSET = '/order-audit/license-front.png';
const DOMESTIC_LICENSE_WHITE_PHOTO_ASSET = '/Preview file/yulan/idp-white-photo.png';
const HONG_KONG_NOTARY_LICENSE_DATA = {
  licenseName: '仇振沣', licenseNo: '33108120000113131', licenseGender: '男', licenseNationality: '中国',
  licenseAddress: '浙江省台州市温岭市大溪镇下新建村50号', licenseBirthDate: '2006-01-13',
  licenseFirstIssueDate: '2021-03-22', licenseValidFromDate: '2021-03-22', licenseValidUntilDate: '2027-03-22',
  licenseValidYears: '6年', licenseCategory: 'C1', licenseArchiveNumber: '', licenseBarcodeNumber: '',
  licenseIssuingAuthority: '广东省汕头市公安局交通警察支队', licenseIssuingRegion: '广东省汕头市',
  idpSurnameEn: 'QIU', idpGivenNameEn: 'ZHENFENG',
} as const;
const DOMESTIC_LICENSE_COMPANION_ORDER_IDS = new Set(['MK2600101', 'MK2600102', 'MK2600103', 'MK2600104']);
const DOMESTIC_LICENSE_COMPANION_FLIGHT_INFO: Record<
  string,
  { arrivalCity: string; arrivalAirport: string; arrivalDateTime: string; flightNumber: string }
> = {
  MK2600101: {
    arrivalCity: '上海市',
    arrivalAirport: '上海浦东国际机场',
    arrivalDateTime: '2026-07-20 14:30',
    flightNumber: 'MU588',
  },
  MK2600102: {
    arrivalCity: '北京市',
    arrivalAirport: '北京首都国际机场',
    arrivalDateTime: '2026-07-22 09:15',
    flightNumber: 'CA982',
  },
  MK2600103: {
    arrivalCity: '广州市',
    arrivalAirport: '广州白云国际机场',
    arrivalDateTime: '2026-07-24 16:20',
    flightNumber: 'CZ310',
  },
  MK2600104: {
    arrivalCity: '深圳市',
    arrivalAirport: '深圳宝安国际机场',
    arrivalDateTime: '2026-07-26 11:40',
    flightNumber: 'ZH921',
  },
};
const REMOVED_PRODUCT_TITLES = new Set(['公证办理服务']);
const DOMESTIC_LICENSE_UNMADE_ORDER_IDS = new Set<string>();
const FORCE_DOMESTIC_LICENSE_UNTRANSLATED_ORDER_IDS = new Set(['MK2600076']);
const PRODUCTION_OPERATOR = '生产端';
const PRODUCTION_NODE_ACTIONS = new Set(['已翻译', '已制作', '已发货']);
const FORCE_UNTRANSLATED_INITIALIZED_ACTION = '初始化为未翻译';
const CHINESE_COMPOUND_SURNAMES = ['欧阳', '太史', '端木', '上官', '司马', '东方', '独孤', '南宫', '万俟', '闻人', '夏侯', '诸葛', '尉迟', '公羊', '赫连', '澹台', '皇甫', '宗政', '濮阳', '公冶', '太叔', '申屠', '公孙', '慕容', '仲孙'] as const;
const NAME_PINYIN_MAP: Record<string, string> = {
  张: 'ZHANG',
  王: 'WANG',
  李: 'LI',
  赵: 'ZHAO',
  孙: 'SUN',
  周: 'ZHOU',
  吴: 'WU',
  郑: 'ZHENG',
  陈: 'CHEN',
  钱: 'QIAN',
  刘: 'LIU',
  黄: 'HUANG',
  何: 'HE',
  马: 'MA',
  朱: 'ZHU',
  林: 'LIN',
  徐: 'XU',
  高: 'GAO',
  谢: 'XIE',
  韩: 'HAN',
  艾: 'AI',
  安: 'AN',
  敖: 'AO',
  白: 'BAI',
  柏: 'BAI',
  包: 'BAO',
  贝: 'BEI',
  毕: 'BI',
  蔡: 'CAI',
  曹: 'CAO',
  曾: 'ZENG',
  常: 'CHANG',
  车: 'CHE',
  成: 'CHENG',
  冯: 'FENG',
  顾: 'GU',
  郭: 'GUO',
  胡: 'HU',
  华: 'HUA',
  蒋: 'JIANG',
  金: 'JIN',
  梁: 'LIANG',
  廖: 'LIAO',
  罗: 'LUO',
  陆: 'LU',
  潘: 'PAN',
  彭: 'PENG',
  邱: 'QIU',
  秦: 'QIN',
  任: 'REN',
  沈: 'SHEN',
  宋: 'SONG',
  苏: 'SU',
  唐: 'TANG',
  田: 'TIAN',
  汪: 'WANG',
  魏: 'WEI',
  许: 'XU',
  肖: 'XIAO',
  薛: 'XUE',
  叶: 'YE',
  余: 'YU',
  袁: 'YUAN',
  钟: 'ZHONG',
  邹: 'ZOU',
  姚: 'YAO',
  夏: 'XIA',
  伟: 'WEI',
  芳: 'FANG',
  明: 'MING',
  丽: 'LI',
  强: 'QIANG',
  杰: 'JIE',
  秀: 'XIU',
  英: 'YING',
  敏: 'MIN',
  浩: 'HAO',
  亮: 'LIANG',
  洋: 'YANG',
  磊: 'LEI',
  欣: 'XIN',
  俊: 'JUN',
  静: 'JING',
  峰: 'FENG',
  宇: 'YU',
  雪: 'XUE',
  知: 'ZHI',
  书: 'SHU',
  禾: 'HE',
  景: 'JING',
  川: 'CHUAN',
  宁: 'NING',
  若: 'RUO',
  岚: 'LAN',
  清: 'QING',
  和: 'HE',
  星: 'XING',
  野: 'YE',
  慕: 'MU',
  晴: 'QING',
  望: 'WANG',
  舒: 'SHU',
  砚: 'YAN',
  秋: 'QIU',
};
const USER_SUBMITTED_REMARKS = new Set(['用户端提交', '代理端提交']);
const USER_SUBMITTED_OPERATORS = new Set(['用户端', '代理端']);
const LEGACY_GARBLED_GENERATED = '\u9422\u71b8\u579a';
const LEGACY_GARBLED_SYSTEM = '\u7eef\u8364\u7cba';
const normalizeLegacyGarbledText = (value: string) =>
  value
    .split(LEGACY_GARBLED_GENERATED).join('生成')
    .split(LEGACY_GARBLED_SYSTEM).join('系统');
const normalizeLegacyGarbledOrder = (order: Order): Order => ({
  ...order,
  remark: normalizeLegacyGarbledText(order.remark),
  logs: order.logs.map((log) => ({
    ...log,
    operator: normalizeLegacyGarbledText(log.operator),
    action: normalizeLegacyGarbledText(log.action),
  })),
});
const hasUserSubmittedMarker = (order: Order) =>
  USER_SUBMITTED_REMARKS.has(order.remark) ||
  order.logs.some((log) => USER_SUBMITTED_OPERATORS.has(log.operator) || log.action.includes('用户端') || log.action.includes('代理端'));
const isDomesticLicenseOrder = (order: Order) =>
  order.productName === DOMESTIC_LICENSE_PRODUCT_TITLE || order.productCategory === 'domestic_license' || Boolean(order.domesticLicenseInfo);
const hasManualAuditApproval = (order: Order) =>
  order.logs.some((log) => log.operator !== '系统' && /审核通过/.test(log.action));
const hasProductionWorkflowLog = (order: Order) =>
  order.logs.some((log) => log.operator === PRODUCTION_OPERATOR && PRODUCTION_NODE_ACTIONS.has(log.action));
const isNotarySystemGeneratedOrder = (order: Order) =>
  order.productCategory === 'notary' &&
  !hasUserSubmittedMarker(order) &&
  (/^notary\d+@example\.com$/i.test(order.customerEmail) ||
    /^notary-seed-\d+@meika\.local$/i.test(order.customerEmail) ||
    order.remark.includes('生成') ||
    order.remark.includes(LEGACY_GARBLED_GENERATED) ||
    order.logs.some((log) => log.operator === '系统' || log.operator === LEGACY_GARBLED_SYSTEM));
const isDomesticLicenseSystemGeneratedOrder = (order: Order) =>
  isDomesticLicenseOrder(order) &&
  (!hasUserSubmittedMarker(order) ||
    /^domestic-(?:untranslated|mgmt)-\d+@example\.com$/i.test(order.customerEmail) ||
    order.domesticLicenseInfo?.other?.includes('样例数据'));

const excludeDomesticLicenseSystemGeneratedOrders = (orders: Order[]) =>
  orders.filter((order) => !isDomesticLicenseSystemGeneratedOrder(order));
const excludeNotarySystemGeneratedOrders = (orders: Order[]) =>
  orders.filter((order) => !isNotarySystemGeneratedOrder(order));

// Persisted demo data can contain the same order more than once after a seed
// migration. Keep one record per order number so list filters and counts stay
// consistent with the detail view.
const dedupeOrdersById = (orders: Order[]) => {
  const seen = new Set<string>();
  return orders.filter((order) => {
    if (seen.has(order.orderId)) {
      return false;
    }

    seen.add(order.orderId);
    return true;
  });
};

const ensureUniqueProductIds = (products: Product[]) => {
  const seen = new Set<string>();
  let nextProductNumber = getNextProductNumericIdFromProducts(products);

  return products.map((product) => {
    if (!seen.has(product.productId)) {
      seen.add(product.productId);
      return product;
    }

    let nextProductId = `MK-${nextProductNumber}`;
    while (seen.has(nextProductId)) {
      nextProductNumber += 1;
      nextProductId = `MK-${nextProductNumber}`;
    }

    nextProductNumber += 1;
    seen.add(nextProductId);
    return { ...product, productId: nextProductId };
  });
};

const getChineseNamePinyinParts = (name: string) => {
  const normalizedName = name.replace(/[\s·.。-]/g, '').trim();
  if (!normalizedName || !/^[\u4e00-\u9fff]+$/u.test(normalizedName)) {
    return { surnamePinyin: '', givenNamePinyin: '' };
  }

  const toPinyin = (value: string) => {
    const tokens = Array.from(value).map((char) => NAME_PINYIN_MAP[char] || '');
    return tokens.every(Boolean) ? tokens.join('') : '';
  };

  const compoundSurname = CHINESE_COMPOUND_SURNAMES.find((surname) => normalizedName.startsWith(surname));
  const surnameLength = compoundSurname ? compoundSurname.length : 1;
  const surname = normalizedName.slice(0, surnameLength);
  const givenName = normalizedName.slice(surnameLength);

  return {
    surnamePinyin: toPinyin(surname),
    givenNamePinyin: givenName ? toPinyin(givenName) : '',
  };
};

const backfillLegacyNamePinyin = (order: Order): Order => {
  if (order.idpSurnameEn?.trim() && order.idpGivenNameEn?.trim()) {
    return order;
  }

  const sourceName = order.licenseName?.trim() || order.customerName?.trim() || '';
  const { surnamePinyin, givenNamePinyin } = getChineseNamePinyinParts(sourceName);
  if (!surnamePinyin && !givenNamePinyin) {
    return order;
  }

  return {
    ...order,
    idpSurnameEn: order.idpSurnameEn?.trim() || surnamePinyin || undefined,
    idpGivenNameEn: order.idpGivenNameEn?.trim() || givenNamePinyin || undefined,
  };
};

const sortLogsByTime = (logs: Order['logs']) =>
  [...logs]
    .map((log, index) => ({ log, index }))
    .sort((a, b) => a.log.time.localeCompare(b.log.time) || a.index - b.index)
    .map(({ log }) => log);

const appendProductionLog = (logs: Order['logs'], action: string, time: string) => [
  ...logs,
  {
    time,
    operator: PRODUCTION_OPERATOR,
    action,
  },
];

const backfillDomesticLicenseProductionLogs = (order: Order) => {
  if (!isDomesticLicenseOrder(order)) {
    return order;
  }

  const existingActions = new Set(order.logs.map((log) => log.action));
  const status = order.status;
  const shouldBackfillTranslated = ['in_production', 'shipped', 'completed'].includes(status);
  const shouldBackfillMade = ['in_production', 'shipped', 'completed'].includes(status);
  const shouldBackfillShipped = ['shipped', 'completed'].includes(status);
  let nextLogs = order.logs;
  let hasChanges = false;

  if (shouldBackfillTranslated && !existingActions.has('已翻译')) {
    const translatedBase = order.shippedAt || order.updatedAt || order.createdAt;
    nextLogs = appendProductionLog(nextLogs, '已翻译', addSecondsToTimestamp(translatedBase, -120));
    hasChanges = true;
  }

  if (shouldBackfillMade && !existingActions.has('已制作')) {
    const madeBase = order.shippedAt || order.updatedAt || order.createdAt;
    nextLogs = appendProductionLog(nextLogs, '已制作', addSecondsToTimestamp(madeBase, -60));
    hasChanges = true;
  }

  if (shouldBackfillShipped && !existingActions.has('已发货')) {
    const shippedBase = order.shippedAt || order.updatedAt || order.createdAt;
    nextLogs = appendProductionLog(nextLogs, '已发货', shippedBase);
    hasChanges = true;
  }

  if (!hasChanges) {
    return order;
  }

  return {
    ...order,
    logs: sortLogsByTime(nextLogs),
  };
};
const PRODUCT_SEEDS: Array<{
  title: string;
  category: ProductCategory;
  weight: number;
  status: Product['status'];
}> = [
  { title: DOMESTIC_LICENSE_PRODUCT_TITLE, category: 'domestic_license', weight: 30, status: 'active' },
  { title: '驾照翻译国际认证件（小白本）', category: 'translation', weight: 29, status: 'active' },
  { title: 'NAATI 澳大利亚认证（电子版）', category: 'translation', weight: 28, status: 'active' },
  { title: 'NAATI 澳大利亚认证（原件）', category: 'translation', weight: 27, status: 'active' },
  { title: 'NZTA 新西兰认证(电子版)', category: 'translation', weight: 26, status: 'active' },
  { title: 'NZTA 新西兰认证(原件)', category: 'translation', weight: 25, status: 'active' },
  { title: '西班牙语言宣誓翻译(电子版)', category: 'translation', weight: 24, status: 'active' },
  { title: '德语宣誓翻译(电子版)', category: 'translation', weight: 23, status: 'active' },
  { title: '法语宣誓翻译(电子版)', category: 'translation', weight: 22, status: 'active' },
  { title: HONG_KONG_NOTARY_PRODUCT_TITLE, category: 'local_language_notary', weight: 21, status: 'active' },
  { title: 'IDP', category: 'idp', weight: 16, status: 'active' },
  { title: 'IDP（加急）', category: 'idp', weight: 15, status: 'active' },
  { title: 'IDD国际驾照', category: 'idp', weight: 14, status: 'active' },
  { title: 'IDD国际驾照（加急）', category: 'idp', weight: 13, status: 'active' },
  { title: DOMESTIC_LICENSE_COMPANION_PRODUCT_TITLE, category: 'domestic_license', weight: 29, status: 'active' },
];

const PRODUCT_SEED_IDENTITY_SET = new Set(PRODUCT_SEEDS.map((seed) => `${seed.category}::${seed.title}`));

const PROCESS_TYPE_ESTIMATED_DAYS: Record<ProcessType, number> = {
  normal: 15,
  priority: 7,
  urgent: 3,
};

const NOTARY_ORDER_NAMES = ['公证单号', '公证双号', '公证海牙单号', '公证海牙双号'];

const isBrowser = () => typeof window !== 'undefined';

const getProductNumericId = (productId: string) => {
  const matchedValue = productId.match(/^MK-(\d+)$/)?.[1];
  const numericValue = Number(matchedValue);
  return Number.isFinite(numericValue) ? numericValue : 0;
};

const getNextProductNumericIdFromProducts = (products: Product[]) =>
  products.reduce((max, product) => Math.max(max, getProductNumericId(product.productId)), 0) + 1;

const getStoredNextProductNumericId = () => {
  if (!isBrowser()) return 0;

  const numericValue = Number(window.localStorage.getItem(PRODUCT_NEXT_ID_STORAGE_KEY));
  return Number.isFinite(numericValue) && numericValue > 0 ? Math.trunc(numericValue) : 0;
};

const persistNextProductNumericId = (products: Product[]) => {
  if (!isBrowser()) return;

  const nextNumericId = Math.max(getStoredNextProductNumericId(), getNextProductNumericIdFromProducts(products));
  window.localStorage.setItem(PRODUCT_NEXT_ID_STORAGE_KEY, String(nextNumericId));
};

const randomDate = (daysBack: number) => {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysBack));
  date.setHours(Math.floor(Math.random() * 12) + 8, Math.floor(Math.random() * 60));
  return formatBeijingTimestamp(date);
};

const getCurrentTimestamp = () => formatBeijingTimestamp();

const buildSeedOrderId = (serial: number) => `MK${String(2026).substring(2)}${String(serial).padStart(5, '0')}`;

const getNextAvailableSeedOrderSerial = (orders: Order[], startSerial: number) => {
  const existingOrderIds = new Set(orders.map((order) => order.orderId));
  let nextSerial = startSerial;
  let nextOrderId = buildSeedOrderId(nextSerial);

  while (existingOrderIds.has(nextOrderId) || REMOVED_ORDER_IDS.has(nextOrderId)) {
    nextSerial += 1;
    nextOrderId = buildSeedOrderId(nextSerial);
  }

  return nextSerial;
};

const addSecondsToTimestamp = (timestamp: string, seconds: number) => {
  const normalizedTimestamp = timestamp.trim();
  const matchedValue = normalizedTimestamp.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!matchedValue) {
    return normalizedTimestamp;
  }

  const [, year, month, day, hour, minute, second] = matchedValue.map(Number);
  const date = new Date(year, month - 1, day, hour, minute, second + seconds);
  return formatBeijingTimestamp(date);
};

const getDefaultEstimatedDays = (name: string) => {
  if (name === 'normal') return PROCESS_TYPE_ESTIMATED_DAYS.normal;
  if (name === 'priority') return PROCESS_TYPE_ESTIMATED_DAYS.priority;
  if (name === 'urgent') return PROCESS_TYPE_ESTIMATED_DAYS.urgent;
  return 3;
};

const getDefaultProcessTypeDescription = (estimatedDays: number) => `${estimatedDays}个工作日`;

const toStringOrFallback = (value: unknown, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

const toNonNegativeInteger = (value: unknown, fallback = 0) => {
  const nextValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(nextValue)) return fallback;
  return Math.max(0, Math.trunc(nextValue));
};

const toPositiveInteger = (value: unknown, fallback: number) => {
  const nextValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(nextValue) || nextValue <= 0) return fallback;
  return Math.max(1, Math.trunc(nextValue));
};

const toNonNegativeNumber = (value: unknown, fallback = 0) => {
  const nextValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(nextValue)) return fallback;
  return Math.max(0, nextValue);
};

const isProductCategory = (value: unknown): value is ProductCategory =>
  typeof value === 'string' && PRODUCT_CATEGORIES.includes(value as ProductCategory);

const isProductStatus = (value: unknown): value is Product['status'] => value === 'active' || value === 'inactive';

const isRemovedProduct = (product: Pick<Product, 'category' | 'title'>) =>
  product.category === 'notary' && REMOVED_PRODUCT_TITLES.has(product.title.trim());

const clonePricing = (pricing: PriceTier[]): PriceTier[] => pricing.map((item) => ({ ...item }));

const cloneProcessType = (processType: ProductProcessType): ProductProcessType => ({
  ...processType,
  pricing: clonePricing(processType.pricing),
});

const cloneProduct = (product: Product): Product => ({
  ...product,
  processTypes: product.processTypes.map(cloneProcessType),
});

const cloneOrder = (order: Order): Order => ({
  ...order,
  logs: order.logs.map((log) => ({ ...log })),
});

const excludeRemovedOrders = (orders: Order[]) => orders.filter((order) => !REMOVED_ORDER_IDS.has(order.orderId));

const isAgentSubmittedPersistedOrder = (order: Order) =>
  hasUserSubmittedMarker(order);

const normalizeNotaryManagementOrderStatus = (order: Order): Order => {
  if (order.productCategory !== 'notary') {
    return order;
  }

  if (order.logs.some((log) => /取消订单/.test(log.action))) {
    return order.status === 'cancelled'
      ? order
      : {
          ...order,
          status: 'cancelled',
          rejectReason: undefined,
          remark: '',
        };
  }

  if (order.status !== 'rejected') {
    return order;
  }

  const hasNotaryOfficeSubmission = Boolean(
    order.pushedNotaryOfficeName?.trim() ||
      order.productionDisplayNotaryOfficeName?.trim() ||
      order.logs.some((log) => /送审至|公证处已接收/.test(log.action)),
  );
  const hasNotaryOfficeRejection = order.logs.some((log) => /公证处审核驳回|公证处.*驳回/.test(log.action));

  if (!hasNotaryOfficeSubmission || !hasNotaryOfficeRejection) {
    return order;
  }

  return {
    ...order,
    status: 'pending_production',
  };
};

const getPushTimeliness = (processType: ProductProcessType, index: number): PushTimeliness => {
  const tone = getProcessTypeTone(processType.name, processType.estimatedDays);

  if (tone === 'urgent') {
    return PUSH_TIMELINESS_OPTIONS[index % 2];
  }

  if (tone === 'priority') {
    return PUSH_TIMELINESS_OPTIONS[(index % 2) + 1];
  }

  return PUSH_TIMELINESS_OPTIONS[(index % 2) + 2];
};

const getPriceByAgentLevel = (pricing: PriceTier[], agentLevel: AgentLevel) =>
  pricing.find((item) => item.agentLevel === agentLevel)?.price || 0;

const buildNextOrderId = (productCategory?: ProductCategory) => {
  if (productCategory === 'local_language_notary') {
    const orderIdPrefix = 'XGGZ';
    const nextSerial =
      _orders.reduce((maxSerial, order) => {
        const matchedSerial = order.orderId.match(/^XGGZ(\d{8})$/)?.[1];
        const serial = Number(matchedSerial);
        return Number.isFinite(serial) ? Math.max(maxSerial, serial) : maxSerial;
      }, 0) + 1;

    return `${orderIdPrefix}${String(nextSerial).padStart(8, '0')}`;
  }

  const currentYearSuffix = getCurrentTimestamp().slice(2, 4) || String(new Date().getFullYear()).slice(-2);
  const orderIdPrefix = `MK${currentYearSuffix}`;
  const existingOrderIds = new Set(_orders.map((order) => order.orderId));
  let nextSerial =
    _orders.reduce((maxSerial, order) => {
      if (!order.orderId.startsWith(orderIdPrefix)) {
        return maxSerial;
      }

      const serial = Number(order.orderId.slice(orderIdPrefix.length));
      return Number.isFinite(serial) ? Math.max(maxSerial, serial) : maxSerial;
    }, 0) + 1;
  let nextOrderId = `${orderIdPrefix}${String(nextSerial).padStart(5, '0')}`;

  while (existingOrderIds.has(nextOrderId)) {
    nextSerial += 1;
    nextOrderId = `${orderIdPrefix}${String(nextSerial).padStart(5, '0')}`;
  }

  return nextOrderId;
};

const buildProcessTypeWithPricing = (
  typeId: string,
  template: {
    name: string;
    description: string;
    weight: number;
    estimatedDays: number;
  },
  getPrice: (agentIndex: number) => number,
): ProductProcessType => ({
  typeId,
  name: template.name,
  description: template.description,
  weight: template.weight,
  estimatedDays: template.estimatedDays,
  pricing: AGENT_LEVELS.map((agentLevel, agentIndex) => ({
    agentLevel,
    price: Math.max(getPrice(agentIndex), 0),
  })),
});

function createProducts(): Product[] {
  return referenceProducts.map((product) => cloneProduct(product as Product));
}

const normalizePricing = (pricing: unknown, fallbackBasePrice: number): PriceTier[] => {
  const pricingList = Array.isArray(pricing) ? pricing : [];

  return AGENT_LEVELS.map((agentLevel, index) => {
    const matchedPricing = pricingList.find((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
      return (item as Partial<PriceTier>).agentLevel === agentLevel;
    }) as Partial<PriceTier> | undefined;

    return {
      agentLevel,
      price: toNonNegativeNumber(matchedPricing?.price, Math.max(fallbackBasePrice - index * 20, 0)),
    };
  });
};

const normalizeProcessType = (value: unknown, productId: string, index: number): ProductProcessType => {
  const record = value && typeof value === 'object' && !Array.isArray(value) ? (value as Partial<ProductProcessType>) : {};
  const fallbackName = PROCESS_TYPES[index] || `办理类型 ${index + 1}`;
  const name = toStringOrFallback(record.name, fallbackName);
  const estimatedDays = toPositiveInteger(record.estimatedDays, getDefaultEstimatedDays(name));
  const defaultPrice =
    normalizePricing(record.pricing, 0).find((pricing) => pricing.agentLevel === 'self')?.price || 0;

  return {
    typeId: toStringOrFallback(record.typeId, `PT-${productId}-${index + 1}`),
    name,
    description: toStringOrFallback(record.description, getDefaultProcessTypeDescription(estimatedDays)),
    weight: toNonNegativeInteger(record.weight, 0),
    estimatedDays,
    ...(typeof record.defaultPrice === 'number' ? { defaultPrice: record.defaultPrice } : {}),
    pricing: typeof record.defaultPrice === 'number'
      ? (Array.isArray(record.pricing) ? record.pricing : []).filter((tier) => PRODUCT_PRICING_LEVELS.includes(tier.agentLevel) && typeof tier.price === 'number' && Number.isFinite(tier.price) && tier.price >= 0).map((tier) => ({ ...tier }))
      : normalizePricing(record.pricing, defaultPrice),
  };
};

const matchesPricingPattern = (pricing: PriceTier[], basePrice: number, priceGap: number) =>
  AGENT_LEVELS.every(
    (agentLevel, agentIndex) => getPriceByAgentLevel(pricing, agentLevel) === Math.max(basePrice - agentIndex * priceGap, 0),
  );

const hasDefaultBuiltInMetadata = (processType: ProductProcessType) => {
  if (!PROCESS_TYPES.includes(processType.name as ProcessType)) {
    return false;
  }

  const estimatedDays = getDefaultEstimatedDays(processType.name);
  return (
    (processType.weight ?? 0) === 0 &&
    processType.estimatedDays === estimatedDays &&
    processType.description.trim() === getDefaultProcessTypeDescription(estimatedDays)
  );
};

const isExactBuiltInProfile = (processTypes: ProductProcessType[], expectedNames: string[]) =>
  processTypes.length === expectedNames.length && expectedNames.every((name, index) => processTypes[index]?.name === name);

const shouldMigrateDefaultProfileProcessTypes = (
  productTitle: string,
  processTypes: ProductProcessType[],
  defaultPrice: number,
) => {
  if (!isDefaultProcessTypeProfileProduct(productTitle) || processTypes.length === 0) {
    return false;
  }

  const currentBasePrice = getPriceByAgentLevel(processTypes[0]?.pricing || [], 'self') || defaultPrice;

  const matchesLegacyThreeTypeProfile =
    isExactBuiltInProfile(processTypes, BUILT_IN_PROCESS_TYPE_KEYS) &&
    processTypes.every(hasDefaultBuiltInMetadata) &&
    processTypes.every((processType, index) => matchesPricingPattern(processType.pricing, 289 + index * 100, 30));

  const matchesLegacyTwoTypeProfile =
    isExactBuiltInProfile(processTypes, DEFAULT_STANDARD_PROCESS_TYPE_KEYS) &&
    processTypes.every(hasDefaultBuiltInMetadata) &&
    processTypes.every((processType, index) => matchesPricingPattern(processType.pricing, currentBasePrice + index * 80, 20));

  return matchesLegacyThreeTypeProfile || matchesLegacyTwoTypeProfile;
};

const buildFallbackProcessTypes = (_productId: string, _productTitle: string, _defaultPrice: number): ProductProcessType[] => [];

const isSystemGeneratedFallbackProcessTypes = (
  productId: string,
  productTitle: string,
  defaultPrice: number,
  processTypes: ProductProcessType[],
) => {
  const fallbackProcessTypes = buildFallbackProcessTypes(productId, productTitle, defaultPrice);

  return (
    processTypes.length === fallbackProcessTypes.length &&
    processTypes.every((processType, index) => {
      const fallbackProcessType = fallbackProcessTypes[index];

      return (
        processType.typeId === fallbackProcessType.typeId &&
        processType.name === fallbackProcessType.name &&
        hasDefaultBuiltInMetadata(processType) &&
        matchesPricingPattern(processType.pricing, defaultPrice + index * 80, 20)
      );
    })
  );
};

const normalizeProcessTypesForProduct = (
  productTitle: string,
  productId: string,
  defaultPrice: number,
  processTypes: ProductProcessType[],
): ProductProcessType[] => {
  if (processTypes.length === 0) {
    return [];
  }

  const defaultProcessTypeKeys = getDefaultProcessTypeKeysForProduct(productTitle);
  const hasLegacyBuiltInProfile =
    processTypes.length === PROCESS_TYPES.length &&
    PROCESS_TYPES.every((processType) => processTypes.some((item) => item.name === processType)) &&
    processTypes.every((item) => PROCESS_TYPES.includes(item.name as ProcessType));

  if (shouldMigrateDefaultProfileProcessTypes(productTitle, processTypes, defaultPrice)) {
    return buildFallbackProcessTypes(productId, productTitle, defaultPrice);
  }

  if (defaultProcessTypeKeys.length < PROCESS_TYPES.length && hasLegacyBuiltInProfile) {
    return processTypes
      .filter((processType): processType is ProductProcessType & { name: ProcessType } =>
        defaultProcessTypeKeys.includes(processType.name as ProcessType),
      )
      .sort(
        (a, b) =>
          defaultProcessTypeKeys.indexOf(a.name as ProcessType) - defaultProcessTypeKeys.indexOf(b.name as ProcessType),
      );
  }

  return processTypes;
};

const normalizeProduct = (value: unknown, index: number): Product => {
  const record = value && typeof value === 'object' && !Array.isArray(value) ? (value as Partial<Product>) : {};
  const fallbackSeed = PRODUCT_SEEDS[index];
  const fallbackId = `MK-${index + 1}`;
  const productId = toStringOrFallback(record.productId, fallbackId);
  const title = toStringOrFallback(record.title, fallbackSeed?.title || `产品 ${index + 1}`);
  const category =
    title === DOMESTIC_LICENSE_PRODUCT_TITLE || title === DOMESTIC_LICENSE_COMPANION_PRODUCT_TITLE
      ? 'domestic_license'
      : isProductCategory(record.category)
        ? record.category
        : fallbackSeed?.category || 'translation';
  const weight = toNonNegativeInteger(record.weight, fallbackSeed?.weight ?? 0);
  const status = isProductStatus(record.status) ? record.status : fallbackSeed?.status || 'inactive';
  const defaultPrice = toNonNegativeNumber(record.defaultPrice, 299);
  const storedProcessTypes = Array.isArray(record.processTypes) ? record.processTypes : undefined;
  const normalizedRawProcessTypes = (storedProcessTypes ?? []).map((processType, processIndex) =>
    normalizeProcessType(processType, productId, processIndex),
  );
  const isSeedProduct = PRODUCT_SEED_IDENTITY_SET.has(`${category}::${title}`);
  const shouldRemoveGeneratedProcessTypes =
    Boolean(storedProcessTypes) &&
    !isSeedProduct &&
    isSystemGeneratedFallbackProcessTypes(productId, title, defaultPrice, normalizedRawProcessTypes);
  const processTypes = normalizeProcessTypesForProduct(
    title,
    productId,
    defaultPrice,
    storedProcessTypes
      ? shouldRemoveGeneratedProcessTypes
        ? []
        : normalizedRawProcessTypes
      : buildFallbackProcessTypes(productId, title, defaultPrice),
  );

  return {
    productId,
    title,
    category,
    description: toStringOrFallback(record.description, `${title}，覆盖多语种与多国家地区场景。`),
    sourceCategory: record.sourceCategory,
    coverImage: typeof record.coverImage === 'string' && record.coverImage ? record.coverImage : undefined,
    defaultPrice: record.sourceCategory && record.defaultPrice === undefined ? undefined : toNonNegativeNumber(record.defaultPrice, getPriceByAgentLevel(processTypes[0]?.pricing || [], 'self')),
    weight,
    status,
    processTypes,
    createdAt: record.sourceCategory ? record.createdAt || '' : toStringOrFallback(record.createdAt, getCurrentTimestamp()),
    updatedAt: record.sourceCategory ? record.updatedAt || '' : toStringOrFallback(record.updatedAt, getCurrentTimestamp()),
  };
};

const persistProducts = () => {
  if (!isBrowser()) return;
  window.localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(_products));
  persistNextProductNumericId(_products);
};

const persistOrders = () => {
  if (!isBrowser()) return;
  window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(_orders));
  window.localStorage.setItem(ORDER_DATA_VERSION_STORAGE_KEY, ORDER_DATA_VERSION);
  window.dispatchEvent(new Event(ORDER_DATA_CHANGED_EVENT));
};

const loadProducts = (): Product[] => {
  const defaultProducts = createProducts();
  if (!isBrowser()) return defaultProducts;

  try {
    const rawValue = window.localStorage.getItem(PRODUCT_STORAGE_KEY);
    if (window.localStorage.getItem(REFERENCE_CATALOG_VERSION_KEY) !== 'done') {
      // Keep the previous catalog recoverable before replacing the demo dataset.
      if (rawValue) window.localStorage.setItem(`${PRODUCT_STORAGE_KEY}-before-reference-import`, rawValue);
      window.localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(defaultProducts));
      window.localStorage.setItem(REFERENCE_CATALOG_VERSION_KEY, 'done');
      persistNextProductNumericId(defaultProducts);
      return defaultProducts;
    }
    if (!rawValue) return defaultProducts;
    const parsedValue: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsedValue)) return defaultProducts;
    const products = ensureUniqueProductIds(parsedValue.map(normalizeProduct));
    window.localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(products));
    persistNextProductNumericId(products);
    return products;
  } catch {
    return defaultProducts;
  }
};

const buildNotaryManagementSeedOrders = (products: Product[]): Order[] => {
  const notaryProduct = products.find((product) => product.category === 'notary');

  return Array.from({ length: NOTARY_MANAGEMENT_SEED_ORDER_COUNT }, (_, index) => {
    const processType = notaryProduct?.processTypes[index % (notaryProduct.processTypes.length || 1)] || {
      name: PROCESS_TYPES[index % PROCESS_TYPES.length],
      typeId: `notary-${PROCESS_TYPES[index % PROCESS_TYPES.length]}`,
      description: '',
      estimatedDays: PROCESS_TYPE_ESTIMATED_DAYS[PROCESS_TYPES[index % PROCESS_TYPES.length]],
      pricing: [],
    };
    const orderId = buildSeedOrderId(90001 + index);
    const customerName = NAMES[index % NAMES.length];
    const createdAt = randomDate(10);

    return {
      orderId,
      customerName,
      customerPhone: PHONES[index % PHONES.length],
      customerPassport: PASSPORTS[index % PASSPORTS.length],
      customerEmail: `notary-demo-${index + 1}@meika.local`,
      productId: notaryProduct?.productId || 'notary-seed',
      productName: NOTARY_ORDER_NAMES[index % NOTARY_ORDER_NAMES.length],
      productCategory: 'notary',
      processType: processType.name,
      processTypeId: processType.typeId,
      pushTimeliness: getPushTimeliness(processType, index),
      channel: CHANNELS[index % CHANNELS.length],
      agentLevel: AGENT_LEVELS[index % AGENT_LEVELS.length],
      lockedPrice: 299,
      status: 'pending_review',
      deliveryAddress: ADDRESSES[index % ADDRESSES.length],
      logisticsCompany: '',
      trackingNumber: '',
      remark: '用户端提交',
      licenseName: customerName,
      licenseNo: `D${20000000 + index}`,
      licenseCategory: index % 2 === 0 ? 'C1' : 'C2',
      language: ['英语', '法语', '德语', '日语'][index % 4],
      createdAt,
      updatedAt: createdAt,
      shippedAt: undefined,
      logs: [{ time: createdAt, operator: '用户端', action: '用户端提交订单' }],
    };
  });
};

const buildHongKongNotarySeedOrder = (products: Product[]): Order[] => {
  const product = products.find((item) => item.category === 'local_language_notary');
  if (!product) {
    return [];
  }

  const createdAt = '2026-09-04 10:30:00';

  return [
    {
      orderId: HONG_KONG_NOTARY_ORDER_ID,
      customerName: '仇振沣',
      customerPhone: '13800138088',
      customerPassport: 'K12345678',
      customerEmail: 'xiaowen.chen@example.com',
      productId: product.productId,
      productName: product.title,
      productCategory: 'local_language_notary',
      channelOrderId: 'HK-CHANNEL-202609040001',
      processType: 'normal',
      pushTimeliness: 'next_day',
      channel: 'private',
      agentLevel: 'self',
      lockedPrice: product.defaultPrice || 309,
      status: 'pending_review',
      deliveryAddress: '香港九龙尖沙咀广东道 30 号新港中心',
      logisticsCompany: '',
      trackingNumber: '',
      remark: '香港当地语言公证件，待审核',
      ...HONG_KONG_NOTARY_LICENSE_DATA,
      language: '繁体中文',
      useCountry: '中国香港',
      idpSurnameEn: 'CHEN',
      idpGivenNameEn: 'XIAOWEN',
      createdAt,
      updatedAt: createdAt,
      logs: [{ time: createdAt, operator: '用户端', action: '用户端提交订单' }],
    },
  ];
};

const buildDeployedDomesticLicenseInfo = (
  values: Pick<
    DomesticLicenseInfo,
    | 'exchangeProvince'
    | 'exchangeCity'
    | 'foreignCountry'
    | 'foreignCity'
    | 'chineseName'
    | 'licenseNumber'
    | 'sex'
  > & { includeWhitePhoto?: boolean },
): DomesticLicenseInfo => {
  const { includeWhitePhoto = false, ...info } = values;

  return {
    ...info,
    expiryDate: '',
    surname: '',
    givenName: '',
    birthDate: '',
    rstr: '',
    hairColor: '',
    eyeColor: '',
    height: '',
    weight: '',
    issueDate: '',
    fileNumber: '',
    classType: '',
    endorsements: '',
    restrictions: '',
    other: '',
    frontPhoto: DOMESTIC_LICENSE_FRONT_ASSET,
    backPhoto: DOMESTIC_LICENSE_BACK_ASSET,
    passportPhoto: DOMESTIC_LICENSE_PASSPORT_ASSET,
    whiteBackgroundPhoto: includeWhitePhoto ? DOMESTIC_LICENSE_WHITE_PHOTO_ASSET : undefined,
    frontPhotos: [DOMESTIC_LICENSE_FRONT_ASSET],
    backPhotos: [DOMESTIC_LICENSE_BACK_ASSET],
    passportPhotos: [DOMESTIC_LICENSE_PASSPORT_ASSET],
    whiteBackgroundPhotos: includeWhitePhoto ? [DOMESTIC_LICENSE_WHITE_PHOTO_ASSET] : [],
  };
};

const buildDeployedDomesticLicenseSeedOrders = (): Order[] => [
  {
    orderId: 'MK2690013',
    customerName: '测试',
    customerPhone: '15577778888',
    customerPassport: 'DL76808888',
    customerEmail: 'y15138550722@gmail.com',
    productId: 'MK-15',
    productName: DOMESTIC_LICENSE_COMPANION_PRODUCT_TITLE,
    productCategory: 'domestic_license',
    processType: '正常办理',
    processTypeId: 'PT-MK-15-1786438622611',
    pushTimeliness: 'instant',
    channel: 'private',
    agentLevel: 'self',
    lockedPrice: 900,
    status: 'pending_production',
    deliveryAddress: '上海市 上海浦东国际机场（PVG）',
    arrivalCity: '上海市',
    arrivalAirport: '上海浦东国际机场（PVG）',
    arrivalDateTime: '2026-09-14 14:00',
    flightNumber: 'CA123123',
    logisticsCompany: '',
    trackingNumber: '',
    remark: '用户端提交',
    licenseName: '王某某',
    licenseNo: 'DL76808888',
    licenseGender: '男',
    licenseNationality: '美国',
    licenseAddress: '美国 佛罗里达州',
    useCountry: '美国',
    domesticLicenseInfo: buildDeployedDomesticLicenseInfo({
      exchangeProvince: '',
      exchangeCity: '',
      foreignCountry: '美国',
      foreignCity: '佛罗里达州',
      chineseName: '王某某',
      licenseNumber: 'DL76808888',
      sex: '男',
      includeWhitePhoto: true,
    }),
    createdAt: '2026-09-06 14:40:08',
    updatedAt: '2026-09-06 14:41:39',
    logs: [
      { time: '2026-09-06 14:40:08', operator: '用户端', action: '订单创建：用户端换国内驾照翻译件确认提交' },
      { time: '2026-09-06 14:41:39', operator: '审核员', action: '审核通过，进入制作中' },
    ],
    idpSurnameEn: 'WANG',
  },
  {
    orderId: 'MK2690012',
    customerName: '肖雨',
    customerPhone: '13488889999',
    customerPassport: 'DL04427732',
    customerEmail: 'y15138550722@gmail.com',
    productId: 'MK-1',
    productName: '换国内驾照翻译件--纸质驾照',
    productCategory: 'domestic_license',
    processType: '加急办理',
    processTypeId: 'PT-MK-1-1786438720887',
    pushTimeliness: 'instant',
    channel: 'private',
    agentLevel: 'self',
    lockedPrice: 250,
    status: 'pending_production',
    deliveryAddress: '上海市 上海市 徐汇区 测试地址',
    logisticsCompany: '',
    trackingNumber: '',
    remark: '用户端提交',
    licenseName: '肖雨',
    licenseNo: 'DL04427732',
    licenseGender: '男',
    licenseNationality: '美国',
    licenseAddress: '美国 德克萨斯州',
    licenseIssuingRegion: '内蒙古自治区 乌海市',
    useCountry: '美国',
    domesticLicenseInfo: buildDeployedDomesticLicenseInfo({
      exchangeProvince: '内蒙古自治区',
      exchangeCity: '乌海市',
      foreignCountry: '美国',
      foreignCity: '德克萨斯州',
      chineseName: '肖雨',
      licenseNumber: 'DL04427732',
      sex: '男',
      includeWhitePhoto: true,
    }),
    createdAt: '2026-09-04 14:47:07',
    updatedAt: '2026-09-04 14:47:29',
    logs: [
      { time: '2026-09-04 14:47:07', operator: '用户端', action: '订单创建：用户端换国内驾照翻译件确认提交' },
      { time: '2026-09-04 14:47:28', operator: '审核员', action: '修改换国内驾照翻译件信息' },
      { time: '2026-09-04 14:47:29', operator: '审核员', action: '审核通过，进入制作中' },
    ],
    idpSurnameEn: 'XIAO',
  },
  {
    orderId: 'MK2690011',
    customerName: '肖雨',
    customerPhone: '13400009999',
    customerPassport: 'DL41978478',
    customerEmail: 'y15138550722@gmail.com',
    productId: 'MK-16',
    productName: '换国内驾照翻译件-卡式-小语种',
    productCategory: 'domestic_license',
    processType: '普通办理',
    processTypeId: 'PT-MK-16-1786438955071',
    pushTimeliness: 'instant',
    channel: 'private',
    agentLevel: 'self',
    lockedPrice: 100,
    status: 'in_production',
    deliveryAddress: '江苏省 南京市 玄武区 宣武区宣武区宣武区宣武区宣武区宣武区',
    logisticsCompany: '',
    trackingNumber: '',
    remark: '用户端提交',
    licenseName: '测试的是',
    licenseNo: 'DL41978478',
    licenseGender: '男',
    licenseNationality: '美国',
    licenseAddress: '美国 加利福尼亚州',
    licenseIssuingRegion: '河北省 唐山市',
    useCountry: '美国',
    domesticLicenseInfo: buildDeployedDomesticLicenseInfo({
      exchangeProvince: '河北省',
      exchangeCity: '唐山市',
      foreignCountry: '美国',
      foreignCity: '加利福尼亚州',
      chineseName: '测试的是',
      licenseNumber: 'DL41978478',
      sex: '男',
    }),
    createdAt: '2026-09-02 17:39:38',
    updatedAt: '2026-09-06 14:35:43',
    logs: [
      { time: '2026-09-02 17:39:38', operator: '用户端', action: '订单创建：用户端换国内驾照翻译件确认提交' },
      { time: '2026-09-04 09:55:18', operator: '审核员', action: '审核通过，进入制作中' },
      { time: '2026-09-04 15:39:11', operator: '管理员', action: '已翻译' },
      { time: '2026-09-06 14:35:43', operator: '管理员', action: '已制作' },
    ],
  },
];

const loadOrders = (products: Product[]): Order[] => {
  const defaultOrders = dedupeOrdersById([
    ...excludeNotarySystemGeneratedOrders(
      excludeDomesticLicenseSystemGeneratedOrders(excludeRemovedOrders(createOrders(products))),
    ),
    ...buildDeployedDomesticLicenseSeedOrders(),
    ...buildNotaryManagementSeedOrders(products),
    ...buildHongKongNotarySeedOrder(products),
    ...buildSmallbookDemoOrders(products),
  ]);
  const defaultNotaryOrders = defaultOrders.filter((order) => order.productCategory === 'notary');
  const defaultNonNotaryOrders = defaultOrders.filter((order) => order.productCategory !== 'notary');

  if (!isBrowser()) {
    return defaultOrders;
  }

  try {
    const rawValue = window.localStorage.getItem(ORDER_STORAGE_KEY);
    const storedOrderDataVersion = window.localStorage.getItem(ORDER_DATA_VERSION_STORAGE_KEY);
    if (!rawValue) {
      window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(defaultOrders));
      window.localStorage.setItem(ORDER_DATA_VERSION_STORAGE_KEY, ORDER_DATA_VERSION);
      return defaultOrders;
    }

    const parsedValue = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsedValue)) {
      return defaultOrders;
    }

    const parsedStoredOrders = dedupeOrdersById(excludeNotarySystemGeneratedOrders(
      excludeDomesticLicenseSystemGeneratedOrders(excludeRemovedOrders(parsedValue as Order[])),
    )).map((order) => {
      const normalizedOrder = backfillLegacyNamePinyin(
        normalizeDomesticLicenseAuditState(normalizeLegacyGarbledOrder(order)),
      );

      return normalizedOrder.orderId === LEGACY_HONG_KONG_NOTARY_ORDER_ID &&
        normalizedOrder.productCategory === 'local_language_notary'
        ? { ...normalizedOrder, orderId: HONG_KONG_NOTARY_ORDER_ID, ...HONG_KONG_NOTARY_LICENSE_DATA }
        : normalizedOrder.orderId === HONG_KONG_NOTARY_ORDER_ID && normalizedOrder.productCategory === 'local_language_notary'
          ? { ...normalizedOrder, ...HONG_KONG_NOTARY_LICENSE_DATA }
          : normalizedOrder;
    });
    const storedOrders = parsedStoredOrders;
    const storedNonNotaryOrders = storedOrders.filter((order) => order.productCategory !== 'notary');
    const storedAgentSubmittedNotaryOrders = storedOrders.filter(
      (order) => order.productCategory === 'notary' && isAgentSubmittedPersistedOrder(order),
    );
    const shouldResetNotaryOrders = storedOrderDataVersion !== ORDER_DATA_VERSION;
    const existingNotaryOrderIds = new Set(
      storedOrders.filter((order) => order.productCategory === 'notary').map((order) => order.orderId),
    );
    const missingDefaultNotaryOrders = defaultNotaryOrders.filter(
      (order) => !existingNotaryOrderIds.has(order.orderId),
    );
    const existingNonNotaryOrderIds = new Set(storedNonNotaryOrders.map((order) => order.orderId));
    const missingDefaultNonNotaryOrders = defaultNonNotaryOrders.filter(
      (order) => !existingNonNotaryOrderIds.has(order.orderId),
    );
    const missingDomesticUntranslatedOrders: Order[] = [];
    const resetKeptOrderIds = new Set(
      [
        ...storedNonNotaryOrders,
        ...storedAgentSubmittedNotaryOrders,
        ...missingDefaultNonNotaryOrders,
        ...missingDomesticUntranslatedOrders,
      ].map((order) => order.orderId),
    );
    const resetDefaultNotaryOrders = defaultNotaryOrders.filter((order) => !resetKeptOrderIds.has(order.orderId));
    const mergedOrders = shouldResetNotaryOrders
      ? [
          ...storedNonNotaryOrders,
          ...storedAgentSubmittedNotaryOrders,
          ...missingDefaultNonNotaryOrders,
          ...missingDomesticUntranslatedOrders,
          ...resetDefaultNotaryOrders,
        ]
      : [
          ...storedOrders.map((order) => backfillLegacyNamePinyin(normalizeDomesticLicenseAuditState(order))),
          ...missingDefaultNonNotaryOrders,
          ...missingDefaultNotaryOrders,
          ...missingDomesticUntranslatedOrders,
        ];
    const normalizedMergedOrders = dedupeOrdersById(
      mergedOrders.map((order) => backfillLegacyNamePinyin(normalizeDomesticLicenseAuditState(order))),
    );
    const resetProductionKey = 'meika-MK2690016-reset-unmade-20261214';
    const resetProductionOrder = normalizedMergedOrders.find((order) => order.orderId === 'MK2690016');
    if (resetProductionOrder && !window.localStorage.getItem(resetProductionKey)) {
      const timestamp = getCurrentTimestamp();
      resetProductionOrder.status = 'pending_production';
      resetProductionOrder.logs = resetProductionOrder.logs.map((log) =>
        log.action === '已制作' || log.action === '已发货'
          ? { ...log, action: `${log.action}（已回退）` }
          : log,
      );
      if (!resetProductionOrder.logs.some((log) => log.action === '已翻译')) {
        resetProductionOrder.logs.push({ time: timestamp, operator: '管理员', action: '已翻译' });
      }
      resetProductionOrder.logs.push({ time: timestamp, operator: '管理员', action: '按要求将生产状态修改为未制作' });
      resetProductionOrder.updatedAt = timestamp;
    }
    window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(normalizedMergedOrders));
    if (resetProductionOrder) window.localStorage.setItem(resetProductionKey, 'done');
    window.localStorage.setItem(ORDER_DATA_VERSION_STORAGE_KEY, ORDER_DATA_VERSION);
    return normalizedMergedOrders;
  } catch {
    return defaultOrders;
  }
};

const findMatchingProcessType = (product: Product, order: Pick<Order, 'processType' | 'processTypeId'>) => {
  if (order.processTypeId) {
    const matchedById = product.processTypes.find((processType) => processType.typeId === order.processTypeId);
    if (matchedById) {
      return matchedById;
    }
  }

  return product.processTypes.find((processType) => processType.name === order.processType) || product.processTypes[0];
};

const syncOrderWithProduct = (order: Order, productsById: Map<string, Product>): Order => {
  const product = productsById.get(order.productId);
  if (!product || (order.productCategory === 'domestic_license' && product.category !== 'domestic_license')) {
    return order;
  }

  // Imported source IDs can overlap older demo IDs belonging to different products.
  // Only synchronize an imported product when the order actually refers to it.
  if (product.sourceCategory && product.title !== order.productName &&
      !product.processTypes.some((type) => type.typeId === order.processTypeId)) {
    return order;
  }

  const matchedProcessType = order.notaryOrderEntryType === 'minority_language'
    ? undefined
    : findMatchingProcessType(product, order);

  return {
    ...order,
    productName:
      product.category === 'notary' || order.productCategory === 'domestic_license' ? order.productName : product.title,
    productCategory: product.category,
    processType: matchedProcessType?.name || order.processType,
    processTypeId: matchedProcessType?.typeId || order.processTypeId,
  };
};

const normalizeForcedUseCountryOrder = (order: Order): Order => {
  if (order.orderId !== FORCE_VATICAN_USE_COUNTRY_ORDER_ID) {
    return order;
  }

  return {
    ...order,
    useCountry: '梵蒂冈',
    domesticLicenseInfo: order.domesticLicenseInfo
      ? {
          ...order.domesticLicenseInfo,
          foreignCountry: '梵蒂冈',
          foreignCity: '梵蒂冈城',
        }
      : order.domesticLicenseInfo,
  };
};

const syncOrdersWithProducts = () => {
  const productsById = new Map(_products.map((product) => [product.productId, product] as const));
  const companionProduct = _products.find((product) => product.title === DOMESTIC_LICENSE_COMPANION_PRODUCT_TITLE);
  let didChange = false;
  const nextOrders = _orders.map((order) => {
    const companionFlightInfo = DOMESTIC_LICENSE_COMPANION_FLIGHT_INFO[order.orderId];
    const normalizedProductOrder =
      companionProduct && DOMESTIC_LICENSE_COMPANION_ORDER_IDS.has(order.orderId)
        ? {
            ...order,
            productId: companionProduct.productId,
            productName: companionProduct.title,
            productCategory: companionProduct.category,
            arrivalCity: order.arrivalCity || companionFlightInfo?.arrivalCity,
            arrivalAirport: order.arrivalAirport || companionFlightInfo?.arrivalAirport,
            arrivalDateTime: order.arrivalDateTime || companionFlightInfo?.arrivalDateTime,
            flightNumber: order.flightNumber || companionFlightInfo?.flightNumber,
          }
        : order;

    const nextOrder = normalizeForcedUseCountryOrder(
      backfillLegacyNamePinyin(
        normalizeDomesticLicenseAuditState(
          normalizeNotaryManagementOrderStatus(syncOrderWithProduct(normalizedProductOrder, productsById)),
        ),
      ),
    );

    if (
      nextOrder.productId !== order.productId ||
      nextOrder.productName !== order.productName ||
      nextOrder.productCategory !== order.productCategory ||
      nextOrder.processType !== order.processType ||
      nextOrder.processTypeId !== order.processTypeId
    ) {
      didChange = true;
    }

    return nextOrder;
  });

  _orders = nextOrders;
  return didChange;
};

const buildDomesticLicenseInfo = (index: number, customerName: string, licenseNumber: string): DomesticLicenseInfo => {
  const exchangeLocation = DOMESTIC_EXCHANGE_LOCATIONS[index % DOMESTIC_EXCHANGE_LOCATIONS.length];
  const foreignLocation = DOMESTIC_FOREIGN_LICENSE_LOCATIONS[index % DOMESTIC_FOREIGN_LICENSE_LOCATIONS.length];

  return {
    exchangeProvince: exchangeLocation.province,
    exchangeCity: exchangeLocation.city,
    foreignCountry: foreignLocation.country,
    foreignCity: foreignLocation.city,
    chineseName: customerName,
    licenseNumber: `DL${licenseNumber.replace(/\D/g, '').slice(-8) || String(62000000 + index)}`,
    expiryDate: `203${index % 5}-0${(index % 9) + 1}-15`,
    surname: ['SMITH', 'JOHNSON', 'BROWN', 'LEE'][index % 4],
    givenName: ['ALEX', 'EMMA', 'DAVID', 'LUCY'][index % 4],
    birthDate: `198${index % 8}-0${(index % 9) + 1}-20`,
    rstr: index % 2 === 0 ? 'NONE' : 'CORR LENS',
    sex: index % 2 === 0 ? '男' : '女',
    hairColor: ['黑色', '棕色', '金色'][index % 3],
    eyeColor: ['棕色', '黑色', '蓝色'][index % 3],
    height: `${168 + (index % 20)}cm`,
    weight: `${58 + (index % 28)}kg`,
    issueDate: `202${index % 4}-0${(index % 9) + 1}-10`,
    fileNumber: `DD${String(900000 + index * 37)}`,
    classType: ['C', 'C1', 'D'][index % 3],
    endorsements: index % 2 === 0 ? 'NONE' : 'M1',
    restrictions: index % 2 === 0 ? 'NONE' : 'CORRECTIVE LENSES',
    other: index % 3 === 0 ? '样例数据，可在管理端审核页修改' : '',
    frontPhoto: '',
    backPhoto: '',
    passportPhoto: '',
    whiteBackgroundPhoto: '',
  };
};

const normalizeDomesticLicenseAuditState = (order: Order): Order => {
  const orderWithoutLicenseOfficerPush = isDomesticLicenseOrder(order) ? { ...order, managementOrderId: undefined } : order;
  const backfilledOrder = backfillDomesticLicenseProductionLogs(orderWithoutLicenseOfficerPush);

  if (FORCE_DOMESTIC_LICENSE_UNTRANSLATED_ORDER_IDS.has(backfilledOrder.orderId) && isDomesticLicenseOrder(backfilledOrder)) {
    return {
      ...backfilledOrder,
      status: 'pending_production',
      logisticsCompany: '',
      trackingNumber: '',
      shippedAt: undefined,
      logs: backfilledOrder.logs.filter((log) => !PRODUCTION_NODE_ACTIONS.has(log.action)),
    };
  }

  if (
    DOMESTIC_LICENSE_UNMADE_ORDER_IDS.has(backfilledOrder.orderId) &&
    isDomesticLicenseOrder(backfilledOrder) &&
    !backfilledOrder.logs.some((log) => log.action === '已制作')
  ) {
    const translatedTime =
      backfilledOrder.logs.find((log) => log.action === '已翻译')?.time || backfilledOrder.updatedAt || backfilledOrder.createdAt;
    const translatedLog = backfilledOrder.logs.find((log) => log.action === '已翻译') || {
      time: translatedTime,
      operator: PRODUCTION_OPERATOR,
      action: '已翻译',
    };

    return {
      ...backfilledOrder,
      status: 'pending_production',
      logs: [
        ...backfilledOrder.logs.filter((log) => !PRODUCTION_NODE_ACTIONS.has(log.action)),
        translatedLog,
      ],
    };
  }

  if (!isDomesticLicenseOrder(backfilledOrder) || backfilledOrder.status !== 'pending_production') {
    return backfilledOrder;
  }

  if (
    hasManualAuditApproval(backfilledOrder) ||
    hasProductionWorkflowLog(backfilledOrder) ||
    backfilledOrder.managementOrderId?.trim()
  ) {
    return backfilledOrder;
  }

  if (
    !hasUserSubmittedMarker(backfilledOrder) &&
    !backfilledOrder.logs.some((log) => log.action === FORCE_UNTRANSLATED_INITIALIZED_ACTION)
  ) {
    return backfilledOrder;
  }

  return {
    ...backfilledOrder,
    status: 'pending_review',
    logisticsCompany: '',
    trackingNumber: '',
    shippedAt: undefined,
    managementOrderId: undefined,
    logs: backfilledOrder.logs.filter((log) => log.action !== FORCE_UNTRANSLATED_INITIALIZED_ACTION),
  };
};

function createOrders(products: Product[]): Order[] {
  if (products.length === 0) {
    return [];
  }

  const orders: Order[] = [];
  const translationProductOrderCounts = new Map<string, number>();
  const standardProducts = products.filter(
    (product) => product.category !== 'notary' && product.category !== 'domestic_license' && product.processTypes.length > 0,
  );

  for (let index = 0; index < 56 && standardProducts.length > 0; index += 1) {
    const product = standardProducts[index % standardProducts.length];
    const productOrderCount = translationProductOrderCounts.get(product.productId) || 0;
    const processType = product.processTypes[productOrderCount % product.processTypes.length] || product.processTypes[0];
    translationProductOrderCounts.set(product.productId, productOrderCount + 1);
    const pushTimeliness = getPushTimeliness(processType, index);
    const status = STATUSES[index % STATUSES.length];
    const channel = CHANNELS[index % 4];
    const agentLevel = AGENT_LEVELS[index % 4];
    const customerName = NAMES[index % NAMES.length];
    const createdAt = randomDate(60);
    const updatedAt = randomDate(10);
    const shippedAt = status === 'shipped' || status === 'completed' ? updatedAt : undefined;

    const logs = [{ time: createdAt, operator: '系统', action: '订单创建' }];

    if (status !== 'pending_review') {
      logs.push({ time: randomDate(30), operator: '运营-小王', action: '审核通过' });
    }
    if (status === 'shipped' || status === 'completed') {
      logs.push({ time: randomDate(15), operator: '运营-小张', action: `录入物流单号 SF${1000000000 + index}` });
    }
    if (status === 'completed') {
      logs.push({ time: randomDate(5), operator: '系统', action: '确认签收，订单完成' });
    }
    if (status === 'cancelled') {
      logs.push({ time: randomDate(30), operator: '运营-小李', action: '审核拒绝：资料不完整' });
    }

    const lockedPrice =
      processType?.pricing.find((item) => item.agentLevel === agentLevel)?.price ||
      product.processTypes[index % product.processTypes.length]?.pricing.find((item) => item.agentLevel === agentLevel)?.price ||
      299;

    if (product.category === 'notary') {
      continue;
    }

    const orderProductName = product.title;
    const domesticLicenseInfo =
      product.category === 'domestic_license'
        ? buildDomesticLicenseInfo(index, customerName, PASSPORTS[index % PASSPORTS.length])
        : undefined;
    const domesticExchangeLocation = domesticLicenseInfo
      ? [domesticLicenseInfo.exchangeProvince, domesticLicenseInfo.exchangeCity].join(' ')
      : undefined;
    const domesticForeignLocation = domesticLicenseInfo
      ? [domesticLicenseInfo.foreignCountry, domesticLicenseInfo.foreignCity].join(' ')
      : undefined;

    orders.push({
      orderId: `MK${String(2026).substring(2)}${String(index + 1).padStart(5, '0')}`,
      customerName,
      customerPhone: PHONES[index % PHONES.length],
      customerPassport: PASSPORTS[index % PASSPORTS.length],
      customerEmail: `user${index + 1}@example.com`,
      productId: product.productId,
      productName: orderProductName,
      productCategory: product.category,
      processType: processType?.name || '',
      processTypeId: processType?.typeId,
      pushTimeliness,
      channel,
      agentLevel,
      lockedPrice,
      status,
      deliveryAddress: ADDRESSES[index % ADDRESSES.length],
      logisticsCompany: status === 'shipped' || status === 'completed' ? '顺丰速运' : '',
      trackingNumber: status === 'shipped' || status === 'completed' ? `SF${1000000000 + index}` : '',
      remark: '',
      licenseName: domesticLicenseInfo?.chineseName,
      licenseNo: domesticLicenseInfo?.licenseNumber,
      licenseCategory: domesticLicenseInfo?.classType,
      licenseGender: domesticLicenseInfo?.sex,
      licenseBirthDate: domesticLicenseInfo?.birthDate,
      licenseAddress: domesticForeignLocation,
      licenseFirstIssueDate: domesticLicenseInfo?.issueDate,
      licenseValidUntilDate: domesticLicenseInfo?.expiryDate,
      licenseArchiveNumber: domesticLicenseInfo?.fileNumber,
      licenseIssuingRegion: domesticExchangeLocation,
      useCountry: domesticLicenseInfo?.foreignCountry,
      managementOrderId: undefined,
      domesticLicenseInfo,
      createdAt,
      updatedAt,
      shippedAt,
      logs,
    });
  }

  const notaryProduct = products.find((product) => product.category === 'notary');
  let nextNotaryOrderSerial = getNextAvailableSeedOrderSerial(orders, orders.length + 1);
  for (let index = 0; index < NOTARY_PENDING_REVIEW_ORDER_COUNT; index += 1) {
    const processType = notaryProduct?.processTypes[index % notaryProduct.processTypes.length] || {
      name: PROCESS_TYPES[index % PROCESS_TYPES.length],
      typeId: `notary-${PROCESS_TYPES[index % PROCESS_TYPES.length]}`,
      description: '',
      estimatedDays: PROCESS_TYPE_ESTIMATED_DAYS[PROCESS_TYPES[index % PROCESS_TYPES.length]],
      pricing: [],
    };
    const pushTimeliness = getPushTimeliness(processType, index + orders.length);
    const customerName = NAMES[orders.length % NAMES.length];
    const createdAt = randomDate(10);
    const orderNum = nextNotaryOrderSerial;

    orders.push({
      orderId: buildSeedOrderId(orderNum),
      customerName,
      customerPhone: PHONES[index % PHONES.length],
      customerPassport: PASSPORTS[index % PASSPORTS.length],
      customerEmail: `notary-seed-${orderNum}@meika.local`,
      productId: notaryProduct?.productId || 'notary-seed',
      productName: NOTARY_ORDER_NAMES[index % NOTARY_ORDER_NAMES.length],
      productCategory: 'notary',
      processType: processType.name,
      processTypeId: processType.typeId,
      pushTimeliness,
      channel: CHANNELS[index % 4],
      agentLevel: AGENT_LEVELS[index % 4],
      lockedPrice: 299,
      status: 'pending_review',
      deliveryAddress: ADDRESSES[index % ADDRESSES.length],
      logisticsCompany: '',
      trackingNumber: '',
      remark: '用户端提交',
      licenseName: customerName,
      licenseNo: `D${20000000 + index}`,
      licenseCategory: index % 2 === 0 ? 'C1' : 'C2',
      language: ['英语', '法语', '德语', '日语'][index % 4],
      createdAt,
      updatedAt: createdAt,
      shippedAt: undefined,
      logs: [
        {
          time: createdAt,
          operator: '用户端',
          action: '用户端提交订单',
        },
      ],
    });

    nextNotaryOrderSerial = getNextAvailableSeedOrderSerial(orders, orderNum + 1);
  }

  const idpProducts = products.filter((product) => product.category === 'idp' && product.processTypes.length > 0);

  for (let index = 0; index < EXTRA_IDP_PENDING_ORDER_COUNT && idpProducts.length > 0; index += 1) {
    const product = idpProducts[index % idpProducts.length];
    const processType = product.processTypes[index % product.processTypes.length] || product.processTypes[0];

    if (!processType) {
      continue;
    }

    const orderNum = getNextAvailableSeedOrderSerial(orders, orders.length + 1);
    const seed = orderNum - 1;
    const createdAt = randomDate(7);
    const customerName = NAMES[seed % NAMES.length];
    const agentLevel = AGENT_LEVELS[seed % AGENT_LEVELS.length];
    const lockedPrice =
      processType.pricing.find((item) => item.agentLevel === agentLevel)?.price ||
      product.processTypes[index % product.processTypes.length]?.pricing.find((item) => item.agentLevel === agentLevel)?.price ||
      299;

    orders.push({
      orderId: `MK${String(2026).substring(2)}${String(orderNum).padStart(5, '0')}`,
      customerName,
      customerPhone: PHONES[seed % PHONES.length],
      customerPassport: PASSPORTS[seed % PASSPORTS.length],
      customerEmail: `idp${orderNum}@example.com`,
      productId: product.productId,
      productName: product.title,
      productCategory: 'idp',
      processType: processType.name,
      processTypeId: processType.typeId,
      pushTimeliness: getPushTimeliness(processType, seed),
      channel: CHANNELS[seed % CHANNELS.length],
      agentLevel,
      lockedPrice,
      status: 'pending_review',
      deliveryAddress: ADDRESSES[seed % ADDRESSES.length],
      logisticsCompany: '',
      trackingNumber: '',
      remark: 'IDP待审核补充数据',
      createdAt,
      updatedAt: createdAt,
      shippedAt: undefined,
      logs: [{ time: createdAt, operator: '系统', action: '订单创建' }],
    });
  }

  const smallbookProduct = products.find(
    (product) => product.category === 'translation' && product.title === SMALLBOOK_PRODUCT_TITLE,
  );

  if (smallbookProduct) {
    const smallbookProcessType = smallbookProduct.processTypes[0];
    for (let index = 0; index < SMALLBOOK_PENDING_REVIEW_ORDER_COUNT; index += 1) {
      const orderNum = 110 + index;
      const seed = orderNum - 1;
      const createdAt = randomDate(3);
      const customerName = NAMES[seed % NAMES.length];
      const agentLevel = AGENT_LEVELS[seed % AGENT_LEVELS.length];
      const lockedPrice =
        smallbookProcessType?.pricing.find((item) => item.agentLevel === agentLevel)?.price ||
        smallbookProduct.defaultPrice ||
        289;

      orders.push({
        orderId: buildSeedOrderId(orderNum),
        customerName,
        customerPhone: PHONES[seed % PHONES.length],
        customerPassport: PASSPORTS[seed % PASSPORTS.length],
        customerEmail: `smallbook${orderNum}@example.com`,
        productId: smallbookProduct.productId,
        productName: smallbookProduct.title,
        productCategory: 'translation',
        processType: smallbookProcessType?.name || '正常办理-普通配送',
        processTypeId: smallbookProcessType?.typeId,
        pushTimeliness: smallbookProcessType ? getPushTimeliness(smallbookProcessType, seed) : 'next_day',
        channel: CHANNELS[index % CHANNELS.length],
        agentLevel,
        lockedPrice,
        status: 'pending_review',
        deliveryAddress: ADDRESSES[seed % ADDRESSES.length],
        logisticsCompany: '',
        trackingNumber: '',
        remark: '小白本待审核补充数据',
        createdAt,
        updatedAt: createdAt,
        shippedAt: undefined,
        logs: [{ time: createdAt, operator: '系统', action: '订单创建' }],
      });
    }
  }

  return excludeNotarySystemGeneratedOrders(excludeDomesticLicenseSystemGeneratedOrders(orders)).map(
    normalizeDomesticLicenseAuditState,
  );
}

let _products = loadProducts();
let _orders = loadOrders(_products);

const migratePersistedOrderImages = () => {
  if (!isBrowser()) return;

  void migrateDomesticLicenseOrderImages(_orders)
    .then(({ didChange, orders }) => {
      if (!didChange) {
        return;
      }

      _orders = orders;
      persistOrders();
    })
    .catch(() => {
      // Keep the order data usable even when the browser blocks IndexedDB.
    });
};

migratePersistedOrderImages();

// Optional local test batch. Personal attachments stay outside public/ and the production bundle.
if (import.meta.env.DEV && isBrowser()) {
  void (async () => {
    const batchKey = 'meika-local-test-orders-20261123-imported';
    if (window.localStorage.getItem(batchKey)) return;
    const response = await fetch('/api/project-files/content?path=.local-test-orders%2Forders.json');
    if (!response.ok) return;
    const orders = await response.json() as Order[];
    if (!Array.isArray(orders)) return;
    for (const order of orders) {
      if (_orders.some((existing) => existing.orderId === order.orderId)) continue;
      const product = _products.find((item) => item.title === order.productName);
      const processType = product?.processTypes.find((item) => /正常|普通/.test(item.name)) || product?.processTypes[0];
      addOrder({
        ...order,
        productId: product?.productId || order.productId,
        processType: processType?.name || order.processType,
        processTypeId: processType?.typeId,
        lockedPrice: processType?.pricing.find((item) => item.agentLevel === 'self')?.price || product?.defaultPrice || order.lockedPrice,
        domesticLicenseInfo: order.domesticLicenseInfo
          ? await saveDomesticLicenseImages(order.domesticLicenseInfo, order.orderId)
          : undefined,
      });
    }
    window.localStorage.setItem(batchKey, 'done');
  })().catch((error) => console.error('本地测试订单导入失败', error));
}

export function getOrders() {
  if (syncOrdersWithProducts()) {
    persistOrders();
  }
  return _orders.map(cloneOrder);
}

export function getOrderById(id: string) {
  if (syncOrdersWithProducts()) {
    persistOrders();
  }
  const order = _orders.find((item) => item.orderId === id);
  return order ? cloneOrder(order) : undefined;
}

export function updateOrder(id: string, updates: Partial<Order>) {
  _orders = _orders.map((order) => {
    if (order.orderId !== id) {
      return order;
    }

    const isShippingTransition = order.status === 'in_production' && updates.status === 'shipped';
    if (!isShippingTransition || updates.shippedAt) {
      return backfillLegacyNamePinyin(normalizeDomesticLicenseAuditState({ ...order, ...updates }));
    }

    const shippedTime = getCurrentTimestamp();
    return backfillLegacyNamePinyin(
      normalizeDomesticLicenseAuditState({
        ...order,
        ...updates,
        shippedAt: shippedTime,
        updatedAt: updates.updatedAt || shippedTime,
      }),
    );
  });
  persistOrders();
}

export function addOrder(order: Omit<Order, 'orderId'> & { orderId?: string }) {
  const nextOrder: Order = backfillLegacyNamePinyin(
    normalizeDomesticLicenseAuditState({
      ...order,
      orderId: order.orderId || buildNextOrderId(order.productCategory),
    }),
  );
  const previousOrders = _orders;

  _orders = [nextOrder, ..._orders];
  try {
    persistOrders();
  } catch (error) {
    _orders = previousOrders;
    throw error;
  }
  return cloneOrder(nextOrder);
}

export function getProducts() {
  return _products.map(cloneProduct);
}

export function getProductById(id: string) {
  const product = _products.find((item) => item.productId === id);
  return product ? cloneProduct(product) : undefined;
}

export function updateProduct(id: string, updates: Partial<Product>) {
  const previousProducts = _products;
  const previousOrders = _orders;

  _products = _products.map((product) => (product.productId === id ? normalizeProduct({ ...product, ...updates }, 0) : product));
  try {
    syncOrdersWithProducts();
    persistProducts();
    persistOrders();
  } catch (error) {
    _products = previousProducts;
    _orders = previousOrders;
    throw error;
  }
}

export function addProduct(product: Product) {
  const previousProducts = _products;
  const previousOrders = _orders;

  _products = [..._products, normalizeProduct(product, _products.length)];
  try {
    syncOrdersWithProducts();
    persistProducts();
    persistOrders();
  } catch (error) {
    _products = previousProducts;
    _orders = previousOrders;
    throw error;
  }
}

export function deleteProduct(id: string) {
  const previousProducts = _products;
  const previousOrders = _orders;

  _products = _products.filter((product) => product.productId !== id);
  try {
    syncOrdersWithProducts();
    persistProducts();
    persistOrders();
  } catch (error) {
    _products = previousProducts;
    _orders = previousOrders;
    throw error;
  }
}

export function getNextProductId() {
  return `MK-${Math.max(getStoredNextProductNumericId(), getNextProductNumericIdFromProducts(_products))}`;
}
