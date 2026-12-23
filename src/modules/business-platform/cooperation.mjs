// Links use stable source identifiers; company names never establish identity.
export function supplementCooperation(state) {
 let changed=false;
 const set=(record,key,value)=>{if(record[key]===undefined){record[key]=value;changed=true;}};
 for(const partner of state.partners||[]){
  let client=state.clients.find(c=>c.sourcePartnerId===partner.id);
  if(!client){client={id:`CLIENT-PARTNER-${partner.id}`,code:partner.id,name:partner.name,type:partner.type==='车行'?'合作车行':'大客户',sourcePartnerId:partner.id,owner:partner.owner||'',contact:partner.contact||'',phone:partner.phone||'',remark:partner.remark||''};state.clients.push(client);changed=true;}
 }
 for(const c of state.clients){
  const oldProgram='支付宝 · 际驾照翻译件-德耀',newProgram='支付宝 · 国际驾照翻译件-德耀';
  if(c.miniProgram===oldProgram){c.miniProgram=newProgram;changed=true;}
  if(Array.isArray(c.miniPrograms)&&c.miniPrograms.includes(oldProgram)){c.miniPrograms=[...new Set(c.miniPrograms.map(value=>value===oldProgram?newProgram:value))];changed=true;}
  const legacyMode={'手工录入':'系统录单','平台接口':'API合作'}[c.accessMode];
  if(legacyMode){c.accessMode=legacyMode;changed=true;}
  const p=(state.partners||[]).find(p=>p.id===c.sourcePartnerId);
  const platform=(state.platforms||[]).find(p=>p.id!=='direct'&&c.id===`CLIENT-${p.id}`);
  if(platform)set(c,'sourcePlatformId',platform.id);
  set(c,'cooperationStatus',p?.status||'待确认');set(c,'businessRule',p?.businessRule||'');set(c,'settlementRule',p?.settlementRule||'');
  set(c,'channelEnabled',!!p||c.type==='代理商');set(c,'accessMode',platform?'API合作':'系统录单');
 }
 return changed;
}
export function cooperationRows(state,filters={}){
 const q=String(filters.q||'').trim().toLowerCase();
 return state.clients.filter(c=>(!q||[c.name,c.code,c.owner,c.contact,c.phone].some(v=>String(v||'').toLowerCase().includes(q)))&&(!filters.clientType||c.type===filters.clientType)&&(!filters.cooperationStatus||c.cooperationStatus===filters.cooperationStatus)&&(!filters.accessMode||c.accessMode===filters.accessMode));
}
