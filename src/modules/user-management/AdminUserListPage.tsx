import React, { useEffect, useMemo, useRef, useState } from 'react';
import './AdminUserListPage.css';

import { LEVELS, STORAGE_KEY, loadUsers, type User } from './userStore';
import { useLocation, useNavigate } from 'react-router-dom';

const money = (cents: number) => (cents / 100).toFixed(2);
const timestamp = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' });
type Modal = { kind: 'edit' | 'adjust' | 'balance' | 'children' | 'delete'; user: User };

const AdminUserListPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [users, setUsers] = useState(loadUsers);
  const [keyword, setKeyword] = useState('');
  const [nickname, setNickname] = useState('');
  const [level, setLevel] = useState('');
  const [filters, setFilters] = useState({ keyword: '', nickname: '', level: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modal, setModal] = useState<Modal | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.userNotice ?? '');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(users)); }
    catch { setNotice('浏览器存储不可用，本次修改仅在当前页面有效'); }
  }, [users]);
  useEffect(() => {
    const syncUsers = (event: StorageEvent) => { if (event.key === STORAGE_KEY || event.key === null) setUsers(loadUsers()); };
    window.addEventListener('storage', syncUsers);
    return () => window.removeEventListener('storage', syncUsers);
  }, []);
  useEffect(() => {
    setError('');
    if (modal) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [modal]);

  const filtered = useMemo(() => users.filter((user) => {
    const query = filters.keyword.trim().toLowerCase();
    return (!query || [user.nickname, user.phone, user.email].some((value) => value.toLowerCase().includes(query))) &&
      user.nickname.toLowerCase().includes(filters.nickname.trim().toLowerCase()) &&
      (!filters.level || user.level === filters.level);
  }), [users, filters]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleUsers = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const open = (next: Modal) => { setNotice(''); setModal(next); };

  const saveUser = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) || '').trim();
    if (modal?.kind !== 'edit') return;
    const editing = modal.user;
    if (!value('nickname')) return setError('请输入用户昵称');
    if (value('email') && users.some((user) => user.id !== editing?.id && user.email.toLowerCase() === value('email').toLowerCase())) {
      return setError('该邮箱已存在，请使用其他邮箱');
    }
    if (value('phone') && !/^\+?[\d\s-]{6,20}$/.test(value('phone'))) return setError('请输入有效的手机号码');
    const user: User = {
      ...editing,
      id: editing?.id || String(Math.max(350101, ...users.map((item) => Number(item.id))) + 1),
      nickname: value('nickname'), email: value('email'), phone: value('phone'),
      level: value('level'), type: value('type'), balance: editing?.balance ?? 0,
      joinedAt: editing?.joinedAt || timestamp(), lastLoginAt: editing?.lastLoginAt || '',
    };
    setUsers((current) => current.map((item) => item.id === user.id ? user : item));
    setModal(null);
    setNotice('用户信息已保存');
  };

  const adjustBalance = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (modal?.kind !== 'adjust') return;
    const form = new FormData(event.currentTarget);
    const input = String(form.get('amount') || '');
    if (!/^\d+(\.\d{1,2})?$/.test(input) || Number(input) <= 0) return setError('请输入大于 0 的金额，最多两位小数');
    const delta = Math.round(Number(input) * 100) * (form.get('direction') === 'decrease' ? -1 : 1);
    const next = modal.user.balance + delta;
    if (!Number.isSafeInteger(next) || next < 0) return setError('调整后的余额不可为负或超出有效范围');
    setUsers((current) => current.map((user) => user.id === modal.user.id ? { ...user, balance: next } : user));
    setModal(null); setNotice('演示余额已调整');
  };

  const exportUsers = () => {
    const headers = ['商户ID', '用户名(邮箱)', '用户昵称', '余额', '子账户数', '手机', '会员等级', '加入时间', '最近登录'];
    const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? "'" : '') + value.replace(/"/g, '""')}"`;
    const rows = filtered.map((user) => [user.id, user.email, user.nickname, money(user.balance), '0', user.phone, user.level, user.joinedAt, user.lastLoginAt]);
    const url = URL.createObjectURL(new Blob(['\uFEFF' + [headers, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = '用户列表.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(`已导出 ${filtered.length} 条用户记录`);
  };

  return (
    <div className="admin-users animate-fadeIn">
      <header className="admin-users__breadcrumb">后台管理 <span>/</span> 用户管理 <span>/</span> 用户列表</header>
      <main className="admin-users__card">
        <h1>用户列表</h1>
        <form className="admin-users__filters" onSubmit={(event) => { event.preventDefault(); setFilters({ keyword, nickname, level }); setPage(1); }}>
          <input aria-label="综合搜索" placeholder="昵称、手机、邮箱" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          <label>用户昵称<input placeholder="请输入代理商名称（至少2个字符）" value={nickname} onChange={(event) => setNickname(event.target.value)} /></label>
          <label>用户等级<select value={level} onChange={(event) => setLevel(event.target.value)}><option value="">请选择用户等级</option>{LEVELS.map((item) => <option key={item}>{item}</option>)}</select></label>
          <div className="admin-users__buttons"><button className="primary" type="submit">搜索</button><button type="button" onClick={() => { setKeyword(''); setNickname(''); setLevel(''); setFilters({ keyword: '', nickname: '', level: '' }); setPage(1); }}>重置</button><button className="primary" type="button" onClick={() => navigate('/users/user-list/add')}>添加</button><button type="button" disabled={!filtered.length} onClick={exportUsers}>用户导出</button></div>
        </form>
        <p className="admin-users__data-hint">演示数据 · 修改仅保存在当前浏览器</p>
        {notice && <p className="admin-users__notice" role="status">{notice}</p>}
        <div className="admin-users__table-wrap" role="region" aria-label="用户列表" tabIndex={0}>
          <table><thead><tr>{['商户ID', '用户名(邮箱)', '用户昵称', '余额', '子账户数', '手机', '会员等级', '加入时间', '最近登录', '操作'].map((title) => <th key={title}>{title}</th>)}</tr></thead>
            <tbody>{visibleUsers.map((user) => <tr key={user.id}>
              <td>{user.id}</td><td>{user.email || '—'}</td><td>{user.nickname}</td>
              <td><button className="text" onClick={() => open({ kind: 'balance', user })}>{money(user.balance)}</button></td>
              <td><button className="text" aria-label={`${user.nickname}的子账户`} onClick={() => open({ kind: 'children', user })}>0</button></td>
              <td>{user.phone || '—'}</td><td><button type="button" className="admin-users__level-button" data-level={user.level} onClick={() => open({ kind: 'edit', user })} aria-label={`修改${user.nickname}的会员等级：${user.level}`}>{user.level}</button></td><td>{user.joinedAt}</td><td>{user.lastLoginAt || '—'}</td>
              <td><div className="admin-users__actions"><button className="text green" onClick={() => open({ kind: 'adjust', user })}>调账</button><button className="text orange" onClick={() => open({ kind: 'edit', user })}>修改</button><button className="text" onClick={() => navigate(`/users/user-list/${user.id}/pricing`)}>价格配置</button><button className="text red" onClick={() => open({ kind: 'delete', user })}>删除</button></div></td>
            </tr>)}{!filtered.length && <tr><td colSpan={10} className="admin-users__empty">暂无符合条件的用户</td></tr>}</tbody>
          </table>
        </div>
        <footer className="admin-users__pagination"><span>共 {filtered.length} 条</span><select aria-label="每页条数" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 20, 50].map((size) => <option key={size} value={size}>{size}条/页</option>)}</select><button aria-label="上一页" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>‹</button>{Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => <button key={number} aria-current={safePage === number ? 'page' : undefined} className={safePage === number ? 'selected' : ''} onClick={() => setPage(number)}>{number}</button>)}<button aria-label="下一页" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>›</button><label>前往 <input aria-label="跳转页码" type="number" min={1} max={totalPages} value={safePage} onChange={(event) => setPage(Math.min(totalPages, Math.max(1, Number(event.target.value) || 1)))} /> 页</label></footer>
      </main>
      <dialog ref={dialogRef} className="admin-users__dialog" aria-labelledby="admin-user-dialog-title" onCancel={() => setModal(null)} onClick={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        {modal && <div className="admin-users__dialog-content"><header><h2 id="admin-user-dialog-title">{{ edit: '修改用户', adjust: '调账', balance: '账户余额', children: '子账户列表', delete: '删除用户' }[modal.kind]}</h2><button aria-label="关闭" onClick={() => setModal(null)}>×</button></header>
          {modal.kind === 'edit' && <form key={modal.user.id} onSubmit={saveUser}>
            <label>用户昵称 <em>*</em><input name="nickname" required maxLength={80} defaultValue={modal.user.nickname} /></label>
            <label>手机号<input name="phone" type="tel" defaultValue={modal.user.phone} /></label>
            <label>邮箱<input name="email" type="email" defaultValue={modal.user.email} /></label>
            <label>用户等级 <em>*</em><select name="level" required defaultValue={modal.user.level}><option value="" disabled>请选择用户等级</option>{LEVELS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label>用户类型<select name="type" defaultValue={modal.user.type}><option>录单用户</option><option>接口用户</option></select></label>
            <p className="admin-users__hint">此表单维护本地演示资料，不创建实际登录账户。</p>
            {error && <p role="alert" className="red">{error}</p>}<footer><button type="button" onClick={() => setModal(null)}>取消</button><button className="primary" type="submit">确定</button></footer>
          </form>}
          {modal.kind === 'adjust' && <form onSubmit={adjustBalance}><p>{modal.user.nickname} · 当前余额 ¥{money(modal.user.balance)}</p><label>调整方向<select name="direction"><option value="increase">增加余额</option><option value="decrease">扣减余额</option></select></label><label>调整金额（元）<input name="amount" type="number" min="0.01" step="0.01" required /></label><p className="admin-users__hint">仅调整本地演示余额。</p>{error && <p role="alert" className="red">{error}</p>}<footer><button type="button" onClick={() => setModal(null)}>取消</button><button className="primary" type="submit">确定</button></footer></form>}
          {modal.kind === 'balance' && <><p>{modal.user.nickname}</p><p className="admin-users__balance">¥{money(modal.user.balance)}</p><p className="admin-users__hint">当前账户余额（演示数据）</p></>}
          {modal.kind === 'children' && <><p>{modal.user.nickname}</p><p className="admin-users__empty">暂无子账户</p></>}
          {modal.kind === 'delete' && <><p>确认删除用户“{modal.user.nickname}”（{modal.user.id}）？</p><footer><button onClick={() => setModal(null)}>取消</button><button className="danger" onClick={() => { setUsers((current) => current.filter((user) => user.id !== modal.user.id)); setModal(null); setNotice('用户已从本地演示列表删除'); }}>确认删除</button></footer></>}
        </div>}
      </dialog>
    </div>
  );
};
export default AdminUserListPage;
