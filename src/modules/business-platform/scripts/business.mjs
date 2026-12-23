import { miniPrograms } from '../miniPrograms.mjs';
import {statuses,round,validateEvent,expectedFor} from '../data/model.mjs';
import {clientContracts,contractsError} from '../contractRules.mjs';
import {clientTypes} from '../clientDirectory.mjs';
const clean=v=>String(v??'').trim().slice(0,500);
const now=()=>new Date().toISOString();
const uid=prefix=>prefix+'-'+crypto.randomUUID().slice(0,12);
const fail=(message,status=400)=>{const e=Error(message);e.status=status;throw e;};
const must=(condition,message)=>{if(!condition)fail(message);};
export function business(db,route,b){
 const audit=message=>{db.activity.unshift({time:now(),message,actor:'本地管理员'});db.activity=db.activity.slice(0,200);};
 const history=(o,message)=>o.history.push({time:now(),actor:'本地管理员',message});
 if(['clients','partners'].includes(route)){
  const list=db[route],existing=b.id&&list.find(x=>x.id===b.id),name=clean(b.name);
  must(!b.id||existing,'档案不存在');must(name,'名称不能为空');
  const clientType=clean(b.type);
  if(route==='clients')must(clientTypes.includes(clientType),'请选择客户类型');
  if(route==='clients'&&b.directoryClientId){
   const selected=db.clients.find(client=>client.id===b.directoryClientId);
   must(selected&&selected.id===b.id&&selected.type===clientType&&selected.name===name,'客户名称与所选类型不匹配，请重新选择');
  }
  if(list.some(x=>x.id!==b.id&&x.name.toLocaleLowerCase()===name.toLocaleLowerCase()&&(route!=='clients'||(x.type||'平台')===clientType)))fail('同类型名称已存在，请勿重复创建',409);
  if(route==='partners'){must(['车行','大客户'].includes(b.type),'渠道仅支持车行或大客户');must(['待确认','合作中','暂停合作'].includes(b.status),'合作状态无效');}
  const record={...(existing||{id:uid(route==='clients'?'CLIENT':'PARTNER')}),name,owner:clean(b.owner),remark:b.remark===undefined?(existing?.remark||''):clean(b.remark)};
  if(route==='clients'){
   const contact=clean(b.contact),phone=clean(b.phone),cooperationStart=clean(b.cooperationStart),cooperationEnd=clean(b.cooperationEnd);
   must(record.owner,'请填写美卡负责人');must(contact,'请填写客户负责人');must(phone,'请填写客户联系方式');
   const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
   must(validDate(cooperationStart)&&validDate(cooperationEnd),'请选择有效的合作开始日期和结束日期');
   must(cooperationEnd>=cooperationStart,'合作结束日期不能早于开始日期');
   const contracts=b.contracts===undefined&&b.contract===undefined?clientContracts(existing):clientContracts(b),error=contracts.length?contractsError(contracts):'';must(!error,error);
   must(contracts.every(file=>clean(file.id)),'合同文件无效');
   must(new Set(contracts.map(file=>file.id)).size===contracts.length,'请勿重复添加合同文件');
   Object.assign(record,{type:clientType,code:existing?.code||'MK-'+crypto.randomUUID().slice(0,8).toUpperCase(),contact,phone,cooperationStart,cooperationEnd,contracts:contracts.map(file=>({id:clean(file.id),name:clean(file.name),size:file.size,type:clean(file.type),...(file.uploadedAt&&Number.isFinite(Date.parse(file.uploadedAt))?{uploadedAt:new Date(file.uploadedAt).toISOString()}:{})}))});
   if(b.cooperation){
    const settings=b.cooperation;
    must(['待确认','合作中','暂停合作','已终止'].includes(settings.status),'合作状态无效');
    must(['API合作','系统录单','小程序跳转'].includes(settings.accessMode),'接入方式无效');
    const platformName=clean(settings.platformName);
    const platformId=settings.platformName===undefined?clean(settings.platformId):(platformName===(existing?.platformName||db.platforms.find(p=>p.id===existing?.sourcePlatformId)?.name)?existing?.sourcePlatformId||'':''),p=db.platforms.find(p=>p.id===platformId&&p.id!=='direct');
    if(settings.platformName!==undefined)record.platformName=settings.accessMode==='API合作'?platformName:'';
    must(settings.accessMode!=='API合作'||(settings.platformName!==undefined?platformName:p),'请输入平台');
    must(!platformId||p,'接入平台不存在');
    must(!platformId||!db.clients.some(c=>c.id!==record.id&&c.sourcePlatformId===platformId),'该平台已关联其他客户');
    if(settings.entryAccountId!==undefined&&settings.accessMode==='系统录单')must(clean(settings.entryAccountId),'请输入主账号');
    if(settings.miniPrograms!==undefined){
     must(Array.isArray(settings.miniPrograms),'关联小程序无效');
     const selected=[...new Set(settings.miniPrograms)];
     must(selected.every(id=>miniPrograms.some(item=>item.id===id)),'请选择有效的关联小程序');
     must(settings.accessMode!=='小程序跳转'||selected.length,'请选择至少一个小程序');
     record.miniPrograms=settings.accessMode==='小程序跳转'?selected:[];delete record.miniProgram;
    }
    if(settings.miniProgram!==undefined&&settings.accessMode==='小程序跳转')must(miniPrograms.some(item=>item.id===settings.miniProgram),'请选择有效的关联小程序');
    if(settings.entryAccountId!==undefined)record.entryAccountId=settings.accessMode==='系统录单'?clean(settings.entryAccountId):'';
    if(settings.miniProgram!==undefined)record.miniProgram=settings.accessMode==='小程序跳转'?clean(settings.miniProgram):'';
    const fee=settings.fee===undefined?(p?.fee||0)*100:Number(settings.fee);must(Number.isFinite(fee)&&fee>=0&&fee<=100,'手续费率须为 0–100%');
    Object.assign(record,{cooperationStatus:settings.status,channelEnabled:settings.channelEnabled===undefined?(existing?.channelEnabled||['合作车行','代理商','大客户'].includes(clientType)):!!settings.channelEnabled,businessRule:settings.businessRule===undefined?(existing?.businessRule||''):clean(settings.businessRule),settlementRule:clean(settings.settlementRule),accessMode:settings.accessMode,sourcePlatformId:platformId});
    let partner=db.partners.find(p=>p.id===record.sourcePartnerId);
    if(record.channelEnabled&&!partner){partner={id:uid('PARTNER'),type:clientType==='合作车行'?'车行':'大客户'};db.partners.push(partner);record.sourcePartnerId=partner.id;}
    if(partner)Object.assign(partner,{name,owner:record.owner,contact:record.contact,phone:record.phone,status:record.channelEnabled?settings.status:'暂停合作',businessRule:record.businessRule,settlementRule:record.settlementRule});
    if(p)Object.assign(p,{fee:fee/100,enabled:settings.platformEnabled===undefined?p.enabled:!!settings.platformEnabled,note:settings.platformNote===undefined?(p.note||''):clean(settings.platformNote)});
   }
   delete record.contract;
  }else Object.assign(record,{type:b.type,status:b.status,businessRule:clean(b.businessRule),settlementRule:clean(b.settlementRule)});
  if(existing)Object.assign(existing,record);else list.push(record);audit((existing?'修改':'新增')+(route==='clients'?'平台客户：':'合作渠道：')+name);return {id:record.id};
 }
 if(route==='orders'||route.startsWith('orders/'))fail('订单管理仅支持聚合展示，请在来源系统处理订单',405);
 if(route==='platforms'){
  const p=db.platforms.find(p=>p.id===b.id);must(p,'平台不存在');const fee=Number(b.fee);must(Number.isFinite(fee)&&fee>=0&&fee<=100,'手续费率须为 0–100%');
  p.fee=fee/100;p.enabled=!!b.enabled;p.note=clean(b.note);audit('保存平台评估 '+p.name+'；费率只适用于新订单');return {ok:true};
 }
 if(route==='mappings'){
  must(db.platforms.some(p=>p.id===b.platform&&p.id!=='direct'),'平台无效');must(clean(b.sku)&&clean(b.spec),'请填写平台商品编码及规格');must(db.products.includes(b.product),'请选择内部产品');
  const mapping=db.mappings.find(m=>m.platform===b.platform&&m.sku===clean(b.sku)&&m.spec===clean(b.spec));
  const rec={id:mapping?.id||uid('MAP'),platform:b.platform,sku:clean(b.sku),spec:clean(b.spec),product:b.product,type:clean(b.type)||'正常办理',updatedAt:now()};if(mapping)Object.assign(mapping,rec);else db.mappings.push(rec);audit('保存商品映射 '+b.sku);return {id:rec.id};
 }
 if(route==='sync'){
  const p=db.platforms.find(p=>p.id===(b.platform||b.channel));must(p&&p.id!=='direct','请选择第三方平台');
  const entry={id:uid('SYNC'),platform:p.id,time:now(),result:'待授权',reason:'尚未获得接口授权，未执行远程同步',attempts:1,history:[{time:now(),message:'检查接入条件：等待平台授权'}]};db.syncLogs.unshift(entry);audit('检查 '+p.name+' 接入条件');return {ok:false,message:entry.reason};
 }
 if(route==='sync/retry'){
  const r=db.syncLogs.find(l=>l.id===b.id);must(r,'同步记录不存在');r.attempts++;r.time=now();r.history.push({time:now(),message:'重试接入检查：仍待平台授权，未执行远程请求'});audit('重试同步检查 '+r.id);return {ok:false,message:'仍待平台授权，已保留重试记录'};
 }
 if(route==='reconcile'){
  must(Array.isArray(b.rows)&&b.rows.length>0&&b.rows.length<=10000,'请导入 1–10,000 行有效账单');const seen=new Set();
  const records=b.rows.map(row=>{
   const key=clean(row.orderId),amount=Number(row.amount);must(key&&row.amount!=null&&clean(row.amount)!==''&&Number.isFinite(amount)&&amount>=0,'账单订单号或实收金额无效');
   let candidates=db.orders.filter(o=>o.id===key||o.externalId===key);if(row.platform)candidates=candidates.filter(o=>o.sourcePlatform===row.platform);
   must(candidates.length<=1,'平台订单号不唯一，请在账单提供 platform 字段');const o=candidates[0],canonical=o?.id||key;
   if(seen.has(canonical)||db.statements.some(s=>s.orderId===canonical))fail('同一订单已导入账单或本次存在重复',409);seen.add(canonical);
   const expected=o?expectedFor(o):null,diff=o?round(amount-expected):null;
   return {id:uid('BILL'),orderId:canonical,externalId:key,channel:o?.sourcePlatform||row.platform||'unknown',amount:round(amount),expected,diff,result:!o?'订单缺失':Math.abs(diff)<.01?'已匹配':'金额差异',payment:o?.amount??null,refund:o?.refund??null,fee:o?.fee??null,createdAt:now(),followups:[]};
  });db.statements.unshift(...records);audit(`导入 ${records.length} 笔账单，自动核对实收金额`);return {count:records.length};
 }
 if(route==='settle'){
  const rows=db.statements.filter(s=>(b.ids||[]).includes(s.id)&&s.result==='已匹配');must(rows.length,'请选择已匹配账单');
  for(const s of rows){s.result='已确认';s.confirmedAt=now();s.confirmedBy='本地管理员';const o=db.orders.find(o=>o.id===s.orderId);if(o){o.settled=true;history(o,'确认本地收款核对结果（未发起打款）');}}
  audit(`确认 ${rows.length} 笔收款核对结果`);return {count:rows.length};
 }
 if(route==='finance/followup'){
  const s=db.statements.find(s=>s.id===b.id);must(s,'账单不存在');must(clean(b.reason)&&clean(b.note),'请填写差异原因及处理说明');
  must(['待跟进','跟进中','已记录处理'].includes(b.status),'跟进状态无效');s.followups??=[];s.followups.push({reason:clean(b.reason),note:clean(b.note),status:b.status,actor:'本地管理员',time:now()});s.followupStatus=b.status;audit('跟进对账差异 '+s.orderId);return {ok:true};
 }
 if(route==='events/config'){
  const existing=b.id&&db.eventConfigs.find(c=>c.id===b.id);must(!b.id||existing,'事件配置不存在');
  must(/^[a-z][a-z0-9_]{2,60}$/.test(b.code||''),'事件编码使用 3–61 位小写字母、数字及下划线');must(clean(b.name)&&clean(b.trigger)&&clean(b.page),'请填写名称、触发时机与页面');
  if(db.eventConfigs.some(c=>c.id!==b.id&&c.code===b.code))fail('事件编码已存在',409);
  must(!existing||existing.code===b.code,'事件编码创建后不可更改');
  const required=Array.isArray(b.required)?[...new Set(b.required.map(clean))]:[];must(required.length&&required.every(k=>/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k)),'必填字段名称无效');
  const c={id:existing?.id||uid('EVT'),code:b.code,name:clean(b.name),category:clean(b.category),trigger:clean(b.trigger),page:clean(b.page),required,enabled:!!b.enabled};if(existing)Object.assign(existing,c);else db.eventConfigs.push(c);audit('保存埋点配置 '+c.code);return {id:c.id};
 }
 if(route==='events/report'){
  must(b.props&&typeof b.props==='object'&&!Array.isArray(b.props),'事件属性应为 JSON 对象');
  const props=structuredClone(b.props),errors=validateEvent(db,b.code,props),e={id:uid('EVENT'),code:clean(b.code),props,time:now(),valid:!errors.length,errors,demo:true};
  db.events.unshift(e);audit(`模拟上报 ${e.code}：${e.valid?'校验通过':errors.join('；')}`);return {id:e.id,valid:e.valid,errors};
 }
 if(route==='events/demo'){
  // 明确标注的本地模拟会话；无第三方站内行为或真实流量。
  const batch=crypto.randomUUID().slice(0,6),codes=['page_view','product_view','application_start','order_submit','payment_success'];let count=0;
  for(let i=0;i<20;i++){const depth=i<4?5:i<8?4:i<12?3:i<16?2:1;for(let step=0;step<depth;step++){
   const code=codes[step],props={sessionId:`demo-${batch}-${i}`,visitorId:`visitor-${batch}-${i%15}`,platform:['ctrip','klook','direct','taobao'][i%4],partnerId:'',product:db.products[0],device:i%3?'移动端':'桌面端',orderId:step===4?`demo-payment-${batch}-${i}`:undefined};
   const errors=validateEvent(db,code,props);db.events.push({id:uid('EVENT'),code,props,time:new Date(Date.now()-(20-i)*60000+step*1000).toISOString(),valid:!errors.length,errors,demo:true});count++;
  }}audit(`生成 ${count} 条模拟事件（20 个会话）`);return {count};
 }
 return null;
}
