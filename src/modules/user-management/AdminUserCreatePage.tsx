import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getProducts } from '../../services/mockDataService';
import { useTranslation } from '../../shared/i18n/config';
import type { PricingAgentLevel, Product, ProductProcessType } from '../../shared/types';
import { getProductProcessTypeLabel } from '../../shared/utils/productProcessType';
import { LEVELS, STORAGE_KEY, loadUsers, type User, type UserProductPricing } from './userStore';
import './AdminUserListPage.css';
import './AdminUserCreatePage.css';

type ProductDraft = { productId: string; usePrice: boolean; prices: Record<string, string> };
const AGENT_LEVELS: Record<string, PricingAgentLevel> = { 一级代理商: 'l1', 二级代理商: 'l2', 三级代理商: 'l3', 自营: 'self', 四级代理商: 'l4', 携程代理商: 'ctrip' };
const getPrice = (product: Product, process: ProductProcessType, level: string) =>
  process.pricing.find((tier) => tier.agentLevel === AGENT_LEVELS[level])?.price ??
  process.defaultPrice ?? product.defaultPrice ?? process.pricing.find((tier) => tier.agentLevel === 'self')?.price;

const AdminUserCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isPricing = Boolean(id);
  const [existingUser, setExistingUser] = useState(() => id ? loadUsers().find((user) => user.id === id) : undefined);
  const pageTitle = isPricing ? '价格配置' : '添加用户';
  const { t } = useTranslation();
  const [products] = useState(getProducts);
  const [level, setLevel] = useState(existingUser?.level ?? '');
  const [selected, setSelected] = useState<ProductDraft[]>(() => (existingUser?.productPricing ?? []).filter((item) => products.some((product) => product.productId === item.productId)).map((item) => ({ productId: item.productId, usePrice: item.usePrice, prices: Object.fromEntries(item.prices.map((price) => [price.typeId, String(price.price)])) })));
  useEffect(() => {
    if (!id) return;
    const syncUser = () => {
      const latest = loadUsers().find((user) => user.id === id);
      setExistingUser(latest);
      setLevel(latest?.level ?? '');
    };
    const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY || event.key === null) syncUser(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', syncUser);
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener('focus', syncUser); };
  }, [id]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const pickerRef = useRef<HTMLDetailsElement>(null);
  const options = useMemo(() => products.filter((product) => product.title.toLowerCase().includes(search.trim().toLowerCase())), [products, search]);
  const updateDraft = (productId: string, update: Partial<ProductDraft>) => setSelected((current) => current.map((item) => item.productId === productId ? { ...item, ...update } : item));
  const toggleProduct = (product: Product) => setSelected((current) => current.some((item) => item.productId === product.productId)
    ? current.filter((item) => item.productId !== product.productId)
    : [...current, { productId: product.productId, usePrice: false, prices: {} }]);

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) || '').trim();
    const users = loadUsers();
    if (isPricing && !users.some((user) => user.id === id)) return setError('用户不存在或已删除，请返回列表');
    if (!isPricing && !value('nickname')) return setError('请输入用户昵称');
    if (!LEVELS.includes(level)) return setError('请选择用户等级');
    if (!isPricing && value('phone') && !/^\+?[\d\s-]{6,20}$/.test(value('phone'))) return setError('请输入有效的手机号码');
    if (!isPricing && value('email') && users.some((user) => user.email.toLowerCase() === value('email').toLowerCase())) return setError('该邮箱已存在，请使用其他邮箱');
    const productPricing: UserProductPricing[] = [];
    for (const draft of selected) {
      const product = products.find((item) => item.productId === draft.productId)!;
      const prices: UserProductPricing['prices'] = [];
      if (draft.usePrice && !product.processTypes.length) return setError(`“${product.title}”暂无办理类型，请先在产品管理中配置`);
      if (draft.usePrice) for (const process of product.processTypes) {
        const raw = draft.prices[process.typeId] ?? String(getPrice(product, process, level) ?? '');
        const price = Number(raw);
        if (!/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isSafeInteger(Math.round(price * 100)) || price < 0) return setError(`请为“${product.title}”的“${getProductProcessTypeLabel(process.name, t)}”填写有效价格，最多两位小数`);
        prices.push({ typeId: process.typeId, price });
      }
      productPricing.push({ productId: product.productId, usePrice: draft.usePrice, prices });
    }
    const user: User = {
      id: String(Math.max(350101, ...users.map((item) => Number(item.id)).filter(Number.isFinite)) + 1),
      nickname: value('nickname'), phone: value('phone'), email: value('email'), level, type: value('type'), balance: 0,
      joinedAt: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }), lastLoginAt: '', productPricing,
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(isPricing ? users.map((item) => item.id === id ? { ...item, productPricing } : item) : [user, ...users])); }
    catch { return setError('保存失败，浏览器存储不可用或空间不足，请重试'); }
    navigate('/users/user-list', { replace: true, state: { userNotice: isPricing ? '产品价格配置已保存' : '用户已添加' } });
  };

  if (isPricing && !existingUser) return <div className="admin-users"><section className="admin-users__card"><p role="alert">用户不存在或已删除</p><button onClick={() => navigate('/users/user-list')}>返回列表</button></section></div>;

  return <div className="admin-users admin-user-create animate-fadeIn">
    <header className="admin-users__breadcrumb">后台管理 <span>/</span> 用户管理 <span>/</span><button className="text" onClick={() => navigate('/users/user-list')}>用户列表</button><span>/</span> {pageTitle}</header>
    <form onSubmit={save}>
      <section className="admin-users__card">
        <div className="admin-user-create__heading"><h1>{pageTitle}</h1><button type="button" onClick={() => navigate('/users/user-list')}>返回列表</button></div>
        <h2>基本信息{isPricing ? '（只读）' : ''}</h2>
        <fieldset className="admin-user-create__fields" disabled={isPricing}>
          <label>用户昵称 <em>*</em><input name="nickname" {...(isPricing ? { value: existingUser?.nickname ?? '' } : {})} required maxLength={80} placeholder="请输入用户昵称" /></label>
          <label>手机号<input name="phone" {...(isPricing ? { value: existingUser?.phone ?? '' } : {})} type="tel" placeholder="请输入手机号" /></label>
          <label>邮箱<input name="email" {...(isPricing ? { value: existingUser?.email ?? '' } : {})} type="email" placeholder="请输入邮箱" /></label>
          <label>用户等级 <em>*</em><select name="level" value={level} required onChange={(event) => setLevel(event.target.value)}><option value="" disabled>请选择用户等级</option>{LEVELS.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>用户类型<select name="type" {...(isPricing ? { value: existingUser?.type ?? '' } : { defaultValue: '录单用户' })}><option>录单用户</option><option>接口用户</option></select></label>
        </fieldset>
      </section>
      <section className="admin-users__card admin-user-create__products" aria-labelledby="user-products-title">
        <h2 id="user-products-title">产品及价格配置</h2>
        <p className="admin-users__hint">可多选产品；采用价格后，为该用户设置各办理类型的专属价格。未采用时沿用产品等级价格，无对应等级价格时显示办理类型默认价格，再沿用产品默认价格。</p>
        <details ref={pickerRef} className="admin-user-create__picker" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null) && pickerRef.current) pickerRef.current.open = false; }} onKeyDown={(event) => { if (event.key === 'Escape' && pickerRef.current) { pickerRef.current.open = false; pickerRef.current.querySelector('summary')?.focus(); } }}>
          <summary>选择产品 <span>{selected.length ? `已选择 ${selected.length} 个产品` : '请选择产品（支持多选）'} ▾</span></summary>
          <div className="admin-user-create__options"><input aria-label="搜索产品" placeholder="输入产品名称搜索" value={search} onChange={(event) => setSearch(event.target.value)} />
            <div>{options.map((product) => <label key={product.productId}><input type="checkbox" checked={selected.some((item) => item.productId === product.productId)} onChange={() => toggleProduct(product)} /><span>{product.title}</span></label>)}{!options.length && <p className="admin-users__hint">暂无匹配产品</p>}</div>
          </div>
        </details>
        {!selected.length ? <p className="admin-users__empty">请选择产品，选择后可配置对应办理类型及价格</p> : <div className="admin-users__table-wrap"><table className="admin-user-create__price-table"><thead><tr><th>产品名称</th><th>是否采用价格</th><th>办理类型</th><th>价格（元）</th><th>操作</th></tr></thead><tbody>
          {selected.map((draft) => {
            const product = products.find((item) => item.productId === draft.productId)!;
            return (product.processTypes.length ? product.processTypes : [null]).map((process, index) => <tr key={`${product.productId}-${process?.typeId ?? 'empty'}`}>
              {index === 0 && <><td rowSpan={Math.max(1, product.processTypes.length)}>{product.title}</td><td rowSpan={Math.max(1, product.processTypes.length)}><div className="admin-user-create__toggle"><button type="button" role="switch" className="admin-user-create__price-switch" aria-label={`${product.title}是否采用价格`} aria-checked={draft.usePrice} onClick={() => updateDraft(product.productId, { usePrice: !draft.usePrice })}><span className="admin-user-create__switch-thumb" /></button><span>{draft.usePrice ? '是' : '否'}</span></div></td></>}
              <td>{process ? getProductProcessTypeLabel(process.name, t) : '暂无办理类型'}</td>
              <td>{process ? <div className="admin-user-create__inline-price">
                <input className="admin-user-create__price-value" aria-label={`${product.title} ${getProductProcessTypeLabel(process.name, t)}价格`} type="text" inputMode="decimal" readOnly={!draft.usePrice} tabIndex={draft.usePrice ? 0 : -1} required={draft.usePrice} placeholder="未配置" title={draft.usePrice ? '点击价格直接修改' : '启用采用价格后可修改'} value={draft.usePrice ? draft.prices[process.typeId] ?? (getPrice(product, process, level)?.toFixed(2) ?? '') : getPrice(product, process, level)?.toFixed(2) ?? ''} onChange={(event) => updateDraft(product.productId, { prices: { ...draft.prices, [process.typeId]: event.target.value } })} onBlur={(event) => {
                  const raw = event.target.value.trim();
                  if (draft.usePrice && /^\d+(\.\d{1,2})?$/.test(raw) && Number.isSafeInteger(Math.round(Number(raw) * 100))) updateDraft(product.productId, { prices: { ...draft.prices, [process.typeId]: Number(raw).toFixed(2) } });
                }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }} />
                <small>{draft.usePrice ? '（用户价格）' : '（产品价格）'}</small>
              </div> : <span>{product.defaultPrice?.toFixed(2) ?? '未配置'} <small>（产品默认价格）</small></span>}</td>
              {index === 0 && <td rowSpan={Math.max(1, product.processTypes.length)}><button type="button" className="text red" aria-label={`移除${product.title}`} onClick={() => toggleProduct(product)}>移除</button></td>}
            </tr>);
          })}
        </tbody></table></div>}
      </section>
      <p className="admin-users__hint">此表单维护本地演示资料，不创建实际登录账户。用户及产品价格配置保存在当前浏览器。</p>
      {error && <p role="alert" className="admin-user-create__error">{error}</p>}
      <footer className="admin-user-create__footer"><button type="button" onClick={() => navigate('/users/user-list')}>取消</button><button type="submit" className="primary">{isPricing ? '保存价格配置' : '保存用户'}</button></footer>
    </form>
  </div>;
};
export default AdminUserCreatePage;
