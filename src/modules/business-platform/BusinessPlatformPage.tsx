import { validateCountRows, supplementSupplierDemoCounts } from './supplierOrderCounts.mjs';
import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { mountPlatform } from './platform.js';
import styles from './platform.css?inline';
import orderStyles from './ordersWorkspace.css?inline';
import initialState from './data/initialState.json';
import { business } from './scripts/business.mjs';
import { supplementDemoOrders } from './demoOrders.mjs';
import { supplementDemoClients } from './demoClients.mjs';
import { clientContracts, contractsError } from './contractRules.mjs';
import { saveContract, readContract, removeContract } from './contractStorage';
import { loadUsers } from '../user-management/userStore';
import { supplementCooperation } from './cooperation.mjs';
import { supplementClientDirectory } from './clientDirectory.mjs';

import { supplementSupplierDirectory } from './supplierDirectory.mjs';

const STORAGE_KEY = 'meika-business-platform-v2';

// Keep the existing prototype's data and validation rules within the admin app.
// A candidate is persisted only after the entire operation succeeds.
async function platformApi(route: string, data?: unknown) {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  const state = saved ? JSON.parse(saved) : structuredClone(initialState);
  const ordersChanged = supplementDemoOrders(state);
  const clientsChanged = supplementDemoClients(state);
  const directoryChanged = supplementClientDirectory(state, loadUsers());
  const cooperationChanged = supplementCooperation(state);
  const suppliersChanged = supplementSupplierDirectory(state);
  const supplierCountsChanged = supplementSupplierDemoCounts(state);
  if (ordersChanged || clientsChanged || directoryChanged || cooperationChanged || suppliersChanged || supplierCountsChanged) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  state.entryAccounts = loadUsers().filter(user => user.type === '录单用户').map(user => ({id:user.id,name:`${user.nickname}（${user.id}）`}));
  if (route === 'state') return state;
  if (route === 'clients/contract') {
    const request = data as {id: string; contractId?: string};
    const client = state.clients.find((item: {id: string}) => item.id === request.id);
    const contract = clientContracts(client).find(item => request.contractId ? item.id === request.contractId : true);
    const file = contract?.id && await readContract(contract.id);
    if (!file) throw new Error('合同文件不存在，请重新上传');
    return file;
  }
  const candidate = structuredClone(state);
  let payload = data as any;
  const uploads: {id: string; file: File}[] = [];
  if (route === 'clients') {
    const { contractFiles = [], retainedContractIds, contractFile: _legacyInput, ...fields } = payload;
    payload = fields;
    if (!Array.isArray(contractFiles) || contractFiles.some(file => !(file instanceof File))) throw new Error('合同文件无效');
    if (contractFiles.length) {
      const error = contractsError(contractFiles);
      if (error) throw new Error(error);
    }
    const existing = clientContracts(state.clients.find((item: {id: string}) => item.id === payload.id));
    if (retainedContractIds !== undefined && (!Array.isArray(retainedContractIds) || retainedContractIds.some(id => !existing.some(item => item.id === id)))) throw new Error('已保存的合同文件无效，请刷新后重试');
    const retained = retainedContractIds === undefined ? existing : existing.filter(item => retainedContractIds.includes(item.id));
    payload.contracts = [...retained, ...contractFiles.map((file: File) => {
      const id = crypto.randomUUID();
      uploads.push({id, file});
      return {id, name: file.name, size: file.size, type: file.type, uploadedAt: new Date().toISOString()};
    })];
    delete payload.contract;
  }
  if (route === 'suppliers/counts') {
    const supplier = (candidate.suppliers || []).find((item: {id:string}) => item.id === payload.id);
    if (!supplier) throw new Error('供应商不存在');
    const rows = validateCountRows(payload.rows);
    const dates = new Set(rows.map(row => row.date));
    if (supplier.orderCountsDemo) supplier.orderCounts = [];
    supplier.orderCountsDemo = false;
    supplier.orderCounts = [...(supplier.orderCounts || []).filter((row: {date:string}) => !dates.has(row.date)), ...rows];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
    return {message: '已导入' + rows.length + '天的订单数量'};
  }
  if (route === 'suppliers') {
    const name = String(payload.name || '').trim();
    const joinedAt = String(payload.joinedAt || '');
    if (!name || name.length > 100) throw new Error('请输入或选择供应商名称，最多100字');
    const joinedUntil = String(payload.joinedUntil || '');
    const cooperationStatus = String(payload.cooperationStatus || '');
    if (!['合作中', '暂停合作', '已终止'].includes(cooperationStatus)) throw new Error('请选择有效的合作状态');
    const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
    if ((joinedAt || joinedUntil) && (!validDate(joinedAt) || !validDate(joinedUntil))) throw new Error('请选择完整有效的合作起止时间，或清空后保存');
    if (joinedUntil < joinedAt) throw new Error('合作结束日期不能早于开始日期');
    candidate.suppliers ||= [];
    const existingIndex = candidate.suppliers.findIndex((item: {id: string}) => item.id === payload.id);
    if (payload.id && existingIndex < 0) throw new Error('供应商不存在，请刷新重试');
    if (candidate.suppliers.some((item: {id: string; name: string}) => item.name === name && item.id !== payload.id)) throw new Error('供应商名称已存在');
    const record = {...(existingIndex >= 0 ? candidate.suppliers[existingIndex] : {}), id: payload.id || crypto.randomUUID(), name, joinedAt, joinedUntil, cooperationStatus, contact: String(payload.contact || '').trim(), phone: String(payload.phone || '').trim()};
    if (existingIndex >= 0) candidate.suppliers[existingIndex] = record;
    else candidate.suppliers.push(record);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
    return {message: '供应商档案已保存'};
  }
  const result = business(candidate, route, payload);
  if (result === null) throw new Error('接口不存在');
  candidate.updatedAt = new Date().toISOString();
  try {
    for (const upload of uploads) await saveContract(upload.id, upload.file);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
  } catch (error) {
    await Promise.allSettled(uploads.map(upload => removeContract(upload.id)));
    throw error;
  }
  return result;
}

export default function BusinessPlatformPage() {
  const { page: routePage, clientId = '' } = useParams();
  const page = clientId ? 'customer-orders' : ['customers', 'channels', 'integrations'].includes(routePage || '') ? 'customers' : routePage || 'dashboard';
  const navigate = useNavigate();
  useEffect(() => {
    if (routePage === 'channels' || routePage === 'integrations') {
      navigate('/business-platform/customers', { replace: true });
    }
  }, [routePage, navigate]);
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<ReturnType<typeof mountPlatform>>();
  const initialPage = useRef(page);
  const initialClientId = useRef(clientId);

  useEffect(() => {
    if (!host.current) return;
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' });
    const sheet = document.createElement('style');
    sheet.textContent = styles + orderStyles;
    root.append(sheet);
    const content = document.createElement('div');
    content.innerHTML = '<div id="app">正在加载业务中台…</div><div id="modal-root"></div><div id="toast" role="status"></div>';
    root.append(content);
    instance.current = mountPlatform(root, initialPage.current, target => navigate(`/business-platform/${['channels', 'integrations'].includes(target) ? 'customers' : target}`), platformApi, initialClientId.current);
    return () => instance.current?.destroy();
  }, [navigate]);

  useEffect(() => {
    instance.current?.setPage(page, clientId);
    window.scrollTo(0, 0);
  }, [page, clientId]);

  return <div ref={host} aria-label="业务中台" style={{ width: '100%', minWidth: 0, alignSelf: 'stretch' }} />;
}
