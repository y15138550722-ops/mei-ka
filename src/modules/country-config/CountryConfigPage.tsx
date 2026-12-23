import React, { useMemo, useState } from 'react';
import ListUnifiedPagination from '../../shared/components/list/ListUnifiedPagination';
import ReferenceTopbar from '../../shared/layouts/ReferenceTopbar';
import './CountryConfigPage.css';

type CountryConfig = { id: number; countryCode: string; countryName: string; languageCode: string; languageName: string; numberPattern: '单双号' | '不限'; hague: boolean; active: boolean; updatedAt: string };
const STORAGE_KEY = 'meika-country-config-v2';
const loadConfigs = (): CountryConfig[] => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as CountryConfig[]; } catch { return []; } };
const CountryConfigPage: React.FC = () => {
  const [configs, setConfigs] = useState<CountryConfig[]>(loadConfigs);
  const [countryCode, setCountryCode] = useState('');
  const [languageCode, setLanguageCode] = useState('');
  const [countryName, setCountryName] = useState('');
  const [status, setStatus] = useState('');
  const [submitted, setSubmitted] = useState({ countryCode: '', languageCode: '', countryName: '', status: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [showEditor, setShowEditor] = useState(false);
  const [draft, setDraft] = useState({ countryCode: '', countryName: '', languageCode: '', languageName: '', numberPattern: '不限' as '单双号' | '不限', hague: false, active: true });
  const [notice, setNotice] = useState('');
  const filtered = useMemo(() => configs.filter((item) => (!submitted.countryCode || item.countryCode.toLowerCase().includes(submitted.countryCode.toLowerCase())) && (!submitted.languageCode || item.languageCode.toLowerCase().includes(submitted.languageCode.toLowerCase())) && (!submitted.countryName || item.countryName.includes(submitted.countryName)) && (!submitted.status || String(item.active) === submitted.status)), [configs, submitted]);
  const persist = (items: CountryConfig[]) => { setConfigs(items); localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); };
  const reset = () => { setCountryCode(''); setLanguageCode(''); setCountryName(''); setStatus(''); setSubmitted({ countryCode: '', languageCode: '', countryName: '', status: '' }); setPage(1); };
  const submit = (event: React.FormEvent) => { event.preventDefault(); if (!draft.countryCode.trim() || !draft.countryName.trim() || !draft.languageCode.trim() || !draft.languageName.trim()) { setNotice('请完整填写国家代码、国家名称、语言代码和语言名称'); return; } const next: CountryConfig = { ...draft, id: Date.now(), countryCode: draft.countryCode.trim().toUpperCase(), countryName: draft.countryName.trim(), languageCode: draft.languageCode.trim().toUpperCase(), languageName: draft.languageName.trim(), updatedAt: new Date().toLocaleString('zh-CN', { hour12: false }) }; persist([next, ...configs]); setShowEditor(false); setNotice('国家配置已新增'); window.setTimeout(() => setNotice(''), 2500); };
  return <><ReferenceTopbar breadcrumb="国家配置"/><main className="app-main animate-fadeIn reference-admin-main country-config-page">
    <div className="page-header"><div><div className="page-header__eyebrow">基础数据</div><h1>国家配置</h1></div><button className="btn btn-primary" onClick={() => setShowEditor(true)}>＋ 新增国家配置</button></div>
    {notice && <div className="alert alert-info" role="status">{notice}</div>}
    <section className="card country-config-page__card"><div className="card-body country-config-page__filters"><div className="form-grid" style={{ gridTemplateColumns: 'repeat(4,minmax(150px,1fr))', alignItems: 'end' }}>
      <label className="form-field"><span>国家代码</span><input className="form-input" value={countryCode} onChange={(e) => setCountryCode(e.target.value)} /></label>
      <label className="form-field"><span>语言代码</span><input className="form-input" value={languageCode} onChange={(e) => setLanguageCode(e.target.value)} /></label>
      <label className="form-field"><span>国家名称</span><input className="form-input" value={countryName} onChange={(e) => setCountryName(e.target.value)} /></label>
      <label className="form-field"><span>状态</span><select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">全部状态</option><option value="true">启用</option><option value="false">停用</option></select></label>
    </div><div className="country-config-page__actions"><button className="btn btn-primary" onClick={() => { setSubmitted({ countryCode, languageCode, countryName, status }); setPage(1); }}>⌕ 搜索</button><button className="btn btn-secondary" onClick={reset}>重置</button></div></div>
      <div className="table-container country-config-page__table"><table className="data-table"><thead><tr>{['ID','国家代码','国家名称','语言代码','语言名称','单双号','海牙','状态','更新时间','操作'].map((item) => <th key={item}>{item}</th>)}</tr></thead><tbody>{filtered.slice((page - 1) * pageSize, page * pageSize).map((item) => <tr key={item.id}><td>{item.id}</td><td>{item.countryCode}</td><td>{item.countryName}</td><td>{item.languageCode}</td><td>{item.languageName}</td><td>{item.numberPattern}</td><td>{item.hague ? '是' : '否'}</td><td><span className={`status-badge status-badge--${item.active ? 'success' : 'muted'}`}>{item.active ? '启用' : '停用'}</span></td><td>{item.updatedAt}</td><td><button className="btn btn-sm btn-secondary" onClick={() => persist(configs.map((row) => row.id === item.id ? { ...row, active: !row.active, updatedAt: new Date().toLocaleString('zh-CN', { hour12: false }) } : row))}>{item.active ? '停用' : '启用'}</button></td></tr>)}{filtered.length === 0 && <tr><td colSpan={10} className="empty-state">暂无数据</td></tr>}</tbody></table></div>
      <div className="card-footer" style={{ display: 'flex', justifyContent: 'flex-end' }}><ListUnifiedPagination currentPage={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} /></div>
    </section>
    {showEditor && <div className="modal-backdrop" onClick={() => setShowEditor(false)}><section className="modal" onClick={(e) => e.stopPropagation()}><form onSubmit={submit}><div className="modal-header"><h2>新增国家配置</h2><button type="button" className="btn btn-ghost" onClick={() => setShowEditor(false)}>关闭</button></div><div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
      <label className="form-field"><span>国家代码</span><input className="form-input" maxLength={3} value={draft.countryCode} onChange={(e) => setDraft({ ...draft, countryCode: e.target.value })} placeholder="例如 TH" required/></label><label className="form-field"><span>国家名称</span><input className="form-input" value={draft.countryName} onChange={(e) => setDraft({ ...draft, countryName: e.target.value })} required/></label><label className="form-field"><span>语言代码</span><input className="form-input" maxLength={8} value={draft.languageCode} onChange={(e) => setDraft({ ...draft, languageCode: e.target.value })} placeholder="例如 th-TH" required/></label><label className="form-field"><span>语言名称</span><input className="form-input" value={draft.languageName} onChange={(e) => setDraft({ ...draft, languageName: e.target.value })} required/></label><label className="form-field"><span>单双号</span><select className="form-input" value={draft.numberPattern} onChange={(e) => setDraft({ ...draft, numberPattern: e.target.value as '单双号' | '不限' })}><option>不限</option><option>单双号</option></select></label><label className="form-field"><span>海牙</span><select className="form-input" value={String(draft.hague)} onChange={(e) => setDraft({ ...draft, hague: e.target.value === 'true' })}><option value="false">否</option><option value="true">是</option></select></label></div><div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditor(false)}>取消</button><button type="submit" className="btn btn-primary">保存</button></div></form></section></div>}
  </main></>;
};
export default CountryConfigPage;
