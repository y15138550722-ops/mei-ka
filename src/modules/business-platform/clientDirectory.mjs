export const clientTypes = ['平台', '合作车行', '代理商', '大客户'];

// Reuse source IDs, import each partner/user once, and keep saved customer contracts and edits.
export function supplementClientDirectory(state, users = []) {
  let changed = false;
  state.clients ||= [];
  for (const client of state.clients) {
    if (!client.type) { client.type = '平台'; changed = true; }
  }
  const add = record => {
    if (state.clients.some(client => client.id === record.id || (record.sourcePartnerId && client.sourcePartnerId === record.sourcePartnerId))) return;
    state.clients.push(record);
    changed = true;
  };
  for (const partner of state.partners || []) {
    if (partner.type !== '车行') continue;
    add({id:`CLIENT-PARTNER-${partner.id}`,code:partner.code || partner.id,name:partner.name,
      type:'合作车行',owner:partner.owner || '',contact:partner.contact || '',phone:partner.phone || '',
      cooperationStart:partner.cooperationStart || '',cooperationEnd:partner.cooperationEnd || '',
      contract:partner.contract,contracts:partner.contracts,remark:partner.remark || '',sourcePartnerId:partner.id});
  }
  for (const user of users) {
    if (!user.level?.includes('代理商')) continue;
    add({id:`CLIENT-AGENT-${user.id}`,code:user.id,name:user.nickname,type:'代理商',
      owner:'',contact:'',phone:user.phone || '',remark:'来自用户管理的代理商档案',sourceUserId:user.id});
  }
  return changed;
}

export function filterClients(clients, filters = {}) {
  const query = (filters.q || '').trim().toLowerCase();
  return clients.filter(client => (!filters.clientType || client.type === filters.clientType) &&
    (!query || [client.name,client.code,client.owner].some(value => String(value || '').toLowerCase().includes(query))));
}
