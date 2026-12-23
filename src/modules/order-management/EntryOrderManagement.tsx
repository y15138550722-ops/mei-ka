import React, { useMemo, useState } from 'react';
import ListUnifiedPagination from '../../shared/components/list/ListUnifiedPagination';
import './EntryOrderManagement.css';

type EntryStatus = '待支付' | '待审核' | '待补资料' | '办理中' | '已完成' | '已取消' | '已退款';
type EntryOrder = { id: string; country: string; system: string; applicant: string; people: number; date: string; service: string; amount: number; status: EntryStatus; created: string };

const seedOrders: EntryOrder[] = [
  { id: 'EC202612021411529714150e965e60bd', country: '韩国', system: '入境申报', applicant: 'ZHENGJIAN,YANGBEN', people: 1, date: '2026-12-02', service: '标准服务（联调）', amount: 0.01, status: '已取消', created: '2026/12/02 14:11' },
  { id: 'EC20261201164929f1e154aa76b03ad1', country: '泰国', system: '泰国数字入境卡', applicant: 'ZHANG,WENTAO', people: 1, date: '2026-12-06', service: '标准服务（联调）', amount: 0.01, status: '待审核', created: '2026/12/01 16:49' },
  { id: 'EC2026112717113212fd31d0bb0ce3d0', country: '泰国', system: '泰国数字入境卡', applicant: 'ZHANG,WENTAO', people: 1, date: '2026-11-30', service: '标准服务（联调）', amount: 0.01, status: '已完成', created: '2026/11/27 17:11' },
  { id: 'EC20261127150820bb7d84399d06a411', country: '马来西亚', system: '马来西亚数字入境卡', applicant: 'ZHANG,WENTAO', people: 2, date: '2026-11-27', service: '标准服务（联调）', amount: 0.02, status: '已完成', created: '2026/11/27 15:08' },
  { id: 'EC20261127142456a65becd066fcac57', country: '泰国', system: '泰国数字入境卡', applicant: 'ZHANG,WENTAO', people: 1, date: '2026-12-01', service: '标准服务（联调）', amount: 0.01, status: '办理中', created: '2026/11/27 14:24' },
  { id: 'EC20261126173616536b79ab6f4352e8', country: '泰国', system: '泰国数字入境卡', applicant: 'ZHANG,WENTAO', people: 1, date: '2026-12-09', service: '标准服务（联调）', amount: 0.01, status: '待补资料', created: '2026/11/26 17:36' },
];
const statuses: EntryStatus[] = ['待支付', '待审核', '待补资料', '办理中', '已完成', '已取消', '已退款'];
const statusClass = (status: EntryStatus) => status === '待审核' || status === '待支付' ? 'warning' : status === '办理中' || status === '待补资料' ? 'info' : status === '已完成' ? 'success' : 'muted';

const EntryOrderManagement: React.FC = () => {
  const [tab, setTab] = useState('全部订单');
  const [keyword, setKeyword] = useState('');
  const [country, setCountry] = useState('');
  const [status, setStatus] = useState('');
  const [service, setService] = useState('');
  const [submitted, setSubmitted] = useState({ keyword: '', country: '', status: '', service: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<EntryOrder | null>(null);
  const rows = useMemo(() => seedOrders.filter((order) => {
    if (tab !== '全部订单' && order.status !== tab) return false;
    if (submitted.country && order.country !== submitted.country) return false;
    if (submitted.status && order.status !== submitted.status) return false;
    if (submitted.service && order.system !== submitted.service) return false;
    if (submitted.keyword && !`${order.id} ${order.applicant} ${order.applicant.slice(-4)}`.toLowerCase().includes(submitted.keyword.toLowerCase())) return false;
    return true;
  }), [tab, submitted]);
  const exportRows = () => {
    const header = ['订单号','目的地','申报系统','申请人','人数','入境日期','服务','金额','状态','提交时间'];
    const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [header, ...rows.map((order) => [order.id, order.country, order.system, order.applicant, order.people, order.date, order.service, order.amount.toFixed(2), order.status, order.created])].map((line) => line.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = '入境订单.csv'; link.click(); URL.revokeObjectURL(url);
  };
  const statusCount = (value: string) => seedOrders.filter((order) => order.status === value).length;
  const now = new Date();
  const todayLabel = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
  const changeTab = (value: string) => { setTab(value); setPage(1); };
  const reset = () => { setKeyword(''); setCountry(''); setStatus(''); setService(''); setSubmitted({ keyword: '', country: '', status: '', service: '' }); setTab('全部订单'); setPage(1); };
  return <div className="entry-orders-layout animate-fadeIn">
    <div className="app-topbar entry-orders-topbar"><button className="entry-orders-collapse" aria-label="收起侧边栏">☰</button><div className="app-topbar__breadcrumb">后台管理 <span>/</span> 入境订单管理</div><div className="entry-orders-user">♙&nbsp; Eric Yin&nbsp;⌄</div></div>
    <main className="app-main entry-orders-page">
    <div className="entry-orders-content">
    <section className="entry-orders-stats">
      {[['今','今日订单', String(seedOrders.filter((order) => order.created.startsWith(todayLabel)).length), '较昨日 0%'], ['审','待审核', String(statusCount('待审核')), '其中加急 0 笔'], ['办','办理中', String(statusCount('办理中')), '平均用时 0 分钟'], ['成','今日已完成', String(seedOrders.filter((order) => order.created.startsWith(todayLabel) && order.status === '已完成').length), '按时完成率 0%']].map(([icon,label,value,note]) => <div className="entry-orders-stat" key={label}><span className="entry-orders-stat__icon">{icon}</span><div className="entry-orders-stat__body"><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>)}
    </section>
    <section className="card"><div className="card-header"><div><h2>筛选订单</h2><p className="text-secondary">支持订单号、申请人姓名或手机号后四位搜索</p></div></div><div className="card-body">
      <div className="form-grid" style={{ gridTemplateColumns: 'repeat(4,minmax(160px,1fr))', alignItems: 'end' }}>
        <label className="form-field"><span>关键词</span><input className="form-input" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="订单号 / 姓名 / 手机号后四位" /></label>
        <label className="form-field"><span>目的地</span><select className="form-input" value={country} onChange={(e) => setCountry(e.target.value)}><option value="">全部目的地</option>{['泰国','马来西亚','韩国','日本'].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="form-field"><span>订单状态</span><select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">全部状态</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="form-field"><span>服务类型</span><select className="form-input" value={service} onChange={(e) => setService(e.target.value)}><option value="">全部服务</option>{['入境申报','泰国数字入境卡','马来西亚数字入境卡','日本入境与海关申报'].map((item) => <option key={item}>{item}</option>)}</select></label>
      </div><div className="entry-orders-filter-actions"><button className="btn btn--primary" onClick={() => { setSubmitted({ keyword, country, status, service }); setPage(1); }}>搜索</button><button className="btn btn--secondary" onClick={reset}>重置</button><button className="btn btn--secondary" onClick={exportRows}>⇩ 导出当前结果</button></div>
    </div><div className="tabs" style={{ padding: '0 20px', overflowX: 'auto' }}><button className={`tabs__item ${tab === '全部订单' ? 'tabs__item--active' : ''}`} onClick={() => changeTab('全部订单')}>全部订单 {seedOrders.length}</button>{statuses.map((item) => <button key={item} className={`tabs__item ${tab === item ? 'tabs__item--active' : ''}`} onClick={() => changeTab(item)}>{item} {statusCount(item)}</button>)}</div>
    <div className="table-container"><table className="data-table"><thead><tr>{['订单号','目的地 / 申报系统','申请人','入境日期','服务 / 金额','订单状态','提交时间','操作'].map((item) => <th key={item}>{item}</th>)}</tr></thead><tbody>{rows.slice((page - 1) * pageSize, page * pageSize).map((order) => <tr key={order.id}><td><button className="link-button" onClick={() => setSelected(order)}>{order.id}</button></td><td><strong>{order.country}</strong><div className="text-secondary">{order.system}</div></td><td>{order.applicant}<div className="text-secondary">共 {order.people} 人</div></td><td>{order.date}</td><td>{order.service}<div className="text-secondary">¥{order.amount.toFixed(2)} · {order.people} 人</div></td><td><span className={`status-badge status-badge--${statusClass(order.status)}`}>{order.status}</span></td><td>{order.created}</td><td><button className="entry-orders-row-action" onClick={() => setSelected(order)}>查看详情</button>{order.status === '待审核' && <button className="entry-orders-row-action" onClick={() => setSelected(order)}>审核</button>}</td></tr>)}{rows.length === 0 && <tr><td colSpan={8} className="empty-state">暂无符合条件的订单</td></tr>}</tbody></table></div>
    <ListUnifiedPagination currentPage={page} pageSize={pageSize} total={rows.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </section>
    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><section className="modal" onClick={(e) => e.stopPropagation()}><div className="modal-header"><h2>订单详情</h2><button className="btn btn-ghost" onClick={() => setSelected(null)}>关闭</button></div><div className="modal-body"><dl className="detail-grid">{[['订单号',selected.id],['目的地',selected.country],['申报系统',selected.system],['申请人',selected.applicant],['人数',`${selected.people} 人`],['入境日期',selected.date],['服务',selected.service],['金额',`¥${selected.amount.toFixed(2)}`],['订单状态',selected.status],['提交时间',selected.created]].map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></div></section></div>}
    </div></main>
  </div>;
};
export default EntryOrderManagement;
