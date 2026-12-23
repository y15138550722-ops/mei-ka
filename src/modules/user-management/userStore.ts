export interface UserProductPricing {
  productId: string;
  usePrice: boolean;
  prices: { typeId: string; price: number }[];
}

export const LEVELS = ['一级代理商', '二级代理商', '三级代理商', '自营', '四级代理商', '携程代理商'];
export const STORAGE_KEY = 'meika-admin-users-demo-v1';
export interface User {
  productPricing?: UserProductPricing[];
  id: string;
  email: string;
  nickname: string;
  balance: number;
  phone: string;
  level: string;
  type: string;
  joinedAt: string;
  lastLoginAt: string;
}
const DEMO_USERS: User[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(350101 - index * 17),
  email: `agent${index + 1}@example.com`,
  nickname: ['测试代理商', '远行翻译服务', '环球旅行', '云海商务服务', '畅行国际', '旅途翻译'][index % 6] + (index >= 6 ? ` ${index + 1}` : ''),
  balance: index % 4 === 0 ? 84000 : index % 3 === 0 ? 100 : 0,
  phone: `1380000${String(index + 1).padStart(4, '0')}`,
  level: LEVELS[index % LEVELS.length],
  type: '录单用户',
  joinedAt: `2026-11-${String(28 - index).padStart(2, '0')} 09:30:00`,
  lastLoginAt: `2026-11-${String(30 - index).padStart(2, '0')} 13:20:00`,
}));
export const loadUsers = (): User[] => {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(data) && data.every((user) => user &&
      ['id', 'email', 'nickname', 'phone', 'level', 'type', 'joinedAt', 'lastLoginAt'].every((key) => typeof user[key] === 'string') &&
      Number.isSafeInteger(user.balance))) return data;
  } catch { /* Use demo data when storage is unavailable or invalid. */ }
  return DEMO_USERS;
};
