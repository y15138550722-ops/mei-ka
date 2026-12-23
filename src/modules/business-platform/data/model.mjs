export const statuses=['待审核','待制作','制作中','待发货','已发货','已完成','已取消','已退款'];
export const round=n=>Math.round((n+Number.EPSILON)*100)/100;
export const eventDefaults=[['page_view','访问落地页','访问','落地页加载','/service'],['product_view','浏览产品','浏览','商品详情展示','/product'],['application_start','开始办理','办理','点击开始办理','/apply'],['order_submit','提交订单','订单','订单提交成功','/order'],['payment_success','支付成功','支付','服务端支付结果确认','/payment']].map(([code,name,category,trigger,page])=>({id:code,code,name,category,trigger,page,required:['sessionId','visitorId','platform','device',...(code==='page_view'?[]:['product']),...(code==='payment_success'?['orderId']:[])],enabled:true}));
export function migrate(db){
 if(db.version>=2)return db;
 db.platforms=db.channels.map(c=>({...c,status:c.id==='direct'?'手工录入':'待评估',lastSync:null}));
 for(const [id,name,short,color] of [['hello','哈啰','哈','#40bcb8'],['tongcheng','同程','同','#abbb42']])db.platforms.splice(-1,0,{id,name,en:name,short,color,fee:0,enabled:true,configured:false,status:'待评估',lastSync:null});
 db.clients=db.platforms.filter(p=>p.id!=='direct').map((p,i)=>({id:'CLIENT-'+p.id,code:'MK-C'+String(i+1).padStart(3,'0'),name:p.name,owner:'',contact:'',phone:'',remark:'文档初始平台客户，联系方式待补充'}));
 db.partners=[['Sixt 国际租车','车行'],['AVIS','车行'],['Enterprise','车行'],['Europcar','车行'],['常州语联','大客户'],['万腾','大客户'],['译沃','大客户']].map(([name,type],i)=>({id:'PARTNER-'+(i+1),name,type,owner:'',status:'待确认',businessRule:'待确认',settlementRule:'待确认',remark:'文档初始名单，尚未确认合作信息'}));
 db.products=[...new Set([...db.orders.map(o=>o.product),'驾照公证','香港公证件'])];
 db.orders.forEach(o=>{o.sourcePlatform=o.channel;o.clientId=db.clients.find(c=>c.name.toLowerCase()===o.customer.toLowerCase())?.id||'';o.partnerId='';o.applicant='';o.refund=0;o.fee=round(o.amount*(db.platforms.find(c=>c.id===o.sourcePlatform)?.fee||0));o.history=[{time:o.paidAt,actor:'参考导入',message:'建立演示记录；当前履约状态为预设'}];});
 db.mappings=[];db.syncLogs=[];db.events=[];db.eventConfigs=structuredClone(eventDefaults);db.version=2;db.updatedAt=new Date().toISOString();
 db.statements.forEach(s=>{s.orderId=db.orders.find(o=>o.id===s.orderId||o.externalId===s.orderId)?.id||s.orderId;s.followups=[];});
 return db;
}
export function validateEvent(db,code,props){
 const cfg=db.eventConfigs.find(c=>c.code===code);const errors=[];
 if(!cfg)errors.push('未配置事件');else{if(!cfg.enabled)errors.push('事件已停用');for(const key of cfg.required)if(props[key]===undefined||props[key]===null||String(props[key]).trim()==='')errors.push('缺少 '+key);}
 if(props.platform&&!db.platforms.some(p=>p.id===props.platform))errors.push('归因平台不存在');
 if(props.partnerId&&!db.partners.some(p=>p.id===props.partnerId))errors.push('合作渠道不存在');
 if(props.product&&!db.products.includes(props.product))errors.push('产品不存在');
 if(props.device&&!['移动端','桌面端','服务端'].includes(props.device))errors.push('访问端无效');
 return errors;
}
export const expectedFor=o=>round(o.amount-(o.refund||0)-(o.fee||0));
