import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { businessOrderNumber, orderCreatedAt, orderMilestones, dateRange } from '../src/modules/business-platform/orderPresentation.mjs';
import { supplementDemoOrders, hongKongLanguages, domesticLicenseProducts, domesticLicenseProcessingTypes, entryCardCountries, entryCardProducts, entryCardProcessingTypes } from '../src/modules/business-platform/demoOrders.mjs';
import { orderTypes, orderType } from '../src/modules/business-platform/orderTypes.mjs';

test('补充七类演示订单及时间，不覆盖既有时间和真实订单，重复加载不重复添加', () => {
  const state = {orders:[
    {id:'DEMO1',demo:true,paidAt:'2026-11-23 10:00:00',product:'翻译件'},
    {id:'DEMO2',demo:true,createdAt:'2026-11-23 09:30:00',product:'翻译件'},
    {id:'real',paidAt:'2026-11-23 10:00:00',product:'翻译件'},
  ], products:[]};
  const now = new Date('2026-12-10T06:00:00Z');
  assert.equal(supplementDemoOrders(state,now),true);
  assert.equal(state.orders.length,88);
  assert.equal(state.orders.find(o=>o.id==='DEMO1').createdAt,'2026-11-23T01:50:00.000Z');
  assert.equal(state.orders.find(o=>o.id==='DEMO2').createdAt,'2026-11-23 09:30:00');
  assert.equal(state.orders.find(o=>o.id==='real').createdAt,undefined);
  for (const type of orderTypes.filter(type=>!['香港公证件订单','宣誓订单'].includes(type))) {
    const rows=state.orders.filter(o=>o.demoSample && !o.demoSampleBatch && orderType(o)===type);
    assert.equal(rows.length,3);
    for (const row of rows) {
      assert.ok(orderCreatedAt(row));
      assert.ok(businessOrderNumber(row));
      assert.ok(row.type);
    }
    assert.deepEqual(orderMilestones(rows.find(o=>o.status==='已完成')).map(s=>s.records.length),[1,1,1,0]);
    assert.deepEqual(orderMilestones(rows.find(o=>o.status==='已取消')).map(s=>s.records.length),[1,0,0,1]);
  }
  assert.equal(new Set(state.orders.map(o=>o.id)).size,state.orders.length);
  assert.equal(supplementDemoOrders(state,now),false);
  assert.equal(state.orders.length,88);
});

test('每类新增十笔、十种来源、八种状态和十个创建时间，升级不重复且保留旧订单', () => {
  const state=JSON.parse(readFileSync(new URL('../src/modules/business-platform/data/initialState.json',import.meta.url)));
  const originalIds=state.orders.map(order=>order.id);
  supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z'));
  assert.equal(state.orders.length,135);
  for(const type of orderTypes) {
    const rows=state.orders.filter(order=>order.demoSampleBatch===(type==='香港公证件订单'?3:2) && orderType(order)===type);
    assert.equal(rows.length,10);
    assert.equal(new Set(rows.map(order=>order.sourcePlatform)).size,10);
    assert.equal(new Set(rows.map(order=>order.status)).size,8);
    assert.equal(new Set(rows.map(order=>order.createdAt)).size,10);
    for(const row of rows) assert.ok(state.platforms.some(platform=>platform.id===row.sourcePlatform));
  }
  for(const id of originalIds) assert.ok(state.orders.some(order=>order.id===id));
  assert.equal(new Set(state.orders.map(order=>order.businessOrderNo).filter(Boolean)).size,85);
  assert.equal(supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z')),false);
  assert.equal(state.orders.length,135);

  // Simulate the existing browser workspace with the initial migration applied.
  state.orders=state.orders.filter(order=>![2,3].includes(order.demoSampleBatch));
  state.demoOrderSampleVersion=1;
  assert.equal(state.orders.length,65);
  assert.equal(supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z')),true);
  assert.equal(state.orders.length,135);
});

test('七类业务编号保留正式编号，翻译拆分类别沿用mk，来源订单号不冒充业务编号', () => {
  for (const [orderType, prefix] of [['小白本订单','mk'],['宣誓订单','mk'],['公证订单','GZ'],['香港公证件订单','XGGZ'],['IDP订单','IDP'],['换国内驾照翻译件订单','HZ'],['入境卡订单','EC']]) {
    assert.equal(businessOrderNumber({ id:'DEMO123456', demo:true, orderType }), prefix+'123456');
    assert.equal(businessOrderNumber({ id:'source', businessOrderNo:prefix+'876543', orderType }), prefix+'876543');
  }
  assert.equal(businessOrderNumber({ id:'source', externalId:'REF-1', orderType:'翻译订单' }), '');
});

test('香港公证独立分类优先于普通公证，识别旧产品及XGGZ正式编号', () => {
  for (const order of [
    {orderType:'香港公证件订单'},
    {product:'香港当地语言公证件'},
    {orderType:'公证订单',product:'香港公证件（英文）'},
    {orderType:'公证订单管理',orderId:'XGGZ00000001'},
    {productCategory:'local_language_notary'},
  ]) assert.equal(orderType(order),'香港公证件订单');
  assert.equal(orderType({product:'公证海牙双号'}),'公证订单');
  assert.equal(orderType({sourcePlatform:'ctrip',product:'香港公证件'}),'小白本订单');
  assert.equal(businessOrderNumber({orderId:'XGGZ00000001',orderType:'公证订单'}),'XGGZ00000001');
});

test('现有版本2仅增补十笔香港订单并正确计入统计，保留旧样例且重复刷新幂等', () => {
  const state=JSON.parse(readFileSync(new URL('../src/modules/business-platform/data/initialState.json',import.meta.url)));
  supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z'));
  state.orders=state.orders.filter(order=>order.demoSampleBatch!==3);
  state.demoOrderSampleVersion=2;
  const original=JSON.stringify(state.orders);
  assert.equal(supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z')),true);
  assert.equal(state.orders.length,135);
  const hongKong=state.orders.filter(order=>orderType(order)==='香港公证件订单');
  assert.equal(hongKong.length,10);
  assert.equal(hongKong.filter(order=>orderCreatedAt(order).startsWith('2026-12-10')).length,6);
  assert.ok(hongKong.every(order=>businessOrderNumber(order).startsWith('XGGZ')));
  assert.equal(JSON.stringify(state.orders.filter(order=>order.demoSampleBatch!==3)),original);
  assert.equal(supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z')),false);
});

test('香港样例迁移为四种语言，不增加订单且不改真实订单', () => {
  const state=JSON.parse(readFileSync(new URL('../src/modules/business-platform/data/initialState.json',import.meta.url)));
  const now=new Date('2026-12-10T06:00:00Z');
  supplementDemoOrders(state,now);
  state.demoOrderSampleVersion=3;
  const hongKong=state.orders.filter(order=>order.demoSampleBatch===3);
  hongKong.forEach(order=>{order.product='香港公证件（繁体中文）';delete order.language;});
  state.products.push('香港公证件（繁体中文）');
  state.orders.push({id:'XGGZ9999',product:'香港当地语言公证件',createdAt:'2026-12-10 08:00:00'});
  assert.equal(supplementDemoOrders(state,now),true);
  assert.equal(state.orders.length,136);
  assert.deepEqual(new Set(hongKong.map(order=>order.language)),new Set(hongKongLanguages));
  assert.ok(hongKong.every(order=>order.product===`香港公证件（${order.language}）`));
  assert.ok(!state.products.includes('香港公证件（繁体中文）'));
  assert.ok(state.products.includes('香港当地语言公证件'));
  assert.equal(state.orders.find(order=>order.id==='XGGZ9999').product,'香港当地语言公证件');
  assert.equal(supplementDemoOrders(state,now),false);
});

test('跨天为没有当日样例的七类补充数据，不移动旧订单且当天不重复添加', () => {
  const state=JSON.parse(readFileSync(new URL('../src/modules/business-platform/data/initialState.json',import.meta.url)));
  supplementDemoOrders(state,new Date('2026-12-10T06:00:00Z'));
  const oldOrders=JSON.stringify(state.orders);
  const nextDay=new Date('2026-12-11T06:00:00Z');
  assert.equal(supplementDemoOrders(state,nextDay),true);
  assert.equal(state.orders.length,205);
  for(const type of orderTypes) {
    const today=state.orders.filter(order=>orderType(order)===type && orderCreatedAt(order).startsWith('2026-12-11'));
    assert.equal(today.length,10);
    assert.equal(new Set(today.map(order=>order.sourcePlatform)).size,10);
  }
  assert.equal(JSON.stringify(state.orders.filter(order=>order.demoSampleBatch!=='daily')),oldOrders);
  assert.equal(supplementDemoOrders(state,nextDay),false);
  assert.equal(state.orders.length,205);
});

test('换国内驾照覆盖四个产品和两种办理类型，入境卡覆盖五国和两种服务', () => {
  const state=JSON.parse(readFileSync(new URL('../src/modules/business-platform/data/initialState.json',import.meta.url)));
  supplementDemoOrders(state,new Date('2026-12-11T06:00:00Z'));
  assert.deepEqual(domesticLicenseProducts,['换国内驾照翻译件-纸质','换国内驾照翻译件-卡式-小语种','换国内驾照翻译件-卡式-常用语种','陪同换证']);
  assert.deepEqual(domesticLicenseProcessingTypes,['加急办理','普通办理']);
  assert.deepEqual(entryCardCountries,['泰国','日本','马来西亚','新加坡','韩国']);
  assert.deepEqual(entryCardProcessingTypes,['正常服务','加急服务']);
  for (const [type,products,types] of [
    ['换国内驾照翻译件订单',domesticLicenseProducts,domesticLicenseProcessingTypes],
    ['入境卡订单',entryCardProducts,entryCardProcessingTypes],
  ]) {
    const rows=state.orders.filter(order=>orderType(order)===type);
    assert.ok(rows.every(order=>products.includes(order.product) && types.includes(order.type)));
    for (const product of products) {
      assert.equal(orderType({product}),type);
      for (const processingType of types) assert.ok(rows.some(order=>order.product===product && order.type===processingType));
      assert.ok(state.products.includes(product));
    }
  }
  assert.equal(orderType({productCategory:'domestic_license'}),'换国内驾照翻译件订单');
});

test('版本5修正旧演示产品与规格，保留其他数据和真实订单，清理旧选项且重复加载幂等', () => {
  const state=JSON.parse(readFileSync(new URL('../src/modules/business-platform/data/initialState.json',import.meta.url)));
  const now=new Date('2026-12-11T06:00:00Z');
  supplementDemoOrders(state,now);
  state.demoOrderSampleVersion=4;
  const domestic=state.orders.filter(order=>orderType(order)==='换国内驾照翻译件订单');
  domestic.forEach((order,index)=>{order.product='换国内驾照翻译件（法语）';order.type=index%2?'纸质版-加急办理':'电子版-正常办理';});
  const entry=state.orders.filter(order=>orderType(order)==='入境卡订单');
  entry.forEach((order,index)=>{order.product='泰国电子入境卡';order.type=index%2?'加急办理':'家庭办理';});
  const real={id:'HZ9999',orderType:'换国内驾照翻译件订单',product:'换国内驾照翻译件（德语）',type:'纸质版-加急办理',createdAt:'2026-12-11 08:00:00'};
  state.orders.push(real);
  state.products.push('换国内驾照翻译件（法语）','换国内驾照翻译件（德语）','换国内驾照翻译件（英语）');
  const unchangedFields=orders=>orders.map(({product,type,...rest})=>rest);
  const before=structuredClone(state.orders),count=state.orders.length;
  assert.equal(supplementDemoOrders(state,now),true);
  assert.equal(state.demoOrderSampleVersion,5);
  assert.equal(state.orders.length,count);
  assert.deepEqual(unchangedFields(state.orders),unchangedFields(before));
  assert.deepEqual(state.orders.find(order=>order.id===real.id),before.find(order=>order.id===real.id));
  assert.deepEqual(new Set(domestic.map(order=>order.product)),new Set(domesticLicenseProducts));
  assert.deepEqual(new Set(domestic.map(order=>order.type)),new Set(domesticLicenseProcessingTypes));
  assert.deepEqual(new Set(entry.map(order=>order.product)),new Set(entryCardProducts));
  assert.deepEqual(new Set(entry.map(order=>order.type)),new Set(entryCardProcessingTypes));
  assert.ok(!state.products.includes('换国内驾照翻译件（法语）'));
  assert.ok(!state.products.includes('换国内驾照翻译件（英语）'));
  assert.ok(state.products.includes(real.product));
  const after=JSON.stringify(state);
  assert.equal(supplementDemoOrders(state,now),false);
  assert.equal(JSON.stringify(state),after);
});

test('旧翻译按具体产品拆分，来源保留，其他五类仍独立归类', () => {
  assert.deepEqual(orderTypes.slice(0,2),['小白本订单','宣誓订单']);
  assert.ok(!orderTypes.includes('翻译订单'));
  for (const sourcePlatform of ['direct','ctrip','klook','taobao']) {
    for (const product of ['驾照翻译国际认证件（小白本）','小白本']) {
      assert.equal(orderType({orderType:'翻译订单',sourcePlatform,product}),'小白本订单');
    }
    for (const product of ['德语宣誓翻译（原件）','法语宣誓翻译（电子版）','西班牙语言宣誓翻译','NAATI 澳大利亚认证','NZTA 新西兰认证','ATIO 加拿大认证']) {
      assert.equal(orderType({orderType:'翻译订单',sourcePlatform,product}),'宣誓订单');
    }
  }
  assert.equal(orderType({productCategory:'sworn_translation'}),'宣誓订单');
  assert.equal(orderType({productCategory:'translation',product:'驾照翻译国际认证件（小白本）'}),'小白本订单');
  assert.equal(orderType({product:'换国内驾照翻译件（法语）'}),'换国内驾照翻译件订单');
  assert.equal(orderType({product:'香港公证件（法语）'}),'香港公证件订单');
  assert.equal(orderType({orderType:'翻译订单'}),'小白本订单');
});

test('拆分保留旧翻译订单履约事件，排除其他订单和另一个子类型的事件', () => {
  const order={id:'mk1234',orderType:'翻译订单',product:'德语宣誓翻译（原件）',history:[
    {orderId:'mk1234',orderType:'翻译订单',code:'order_created',time:'2026-12-11 09:00:00'},
    {orderId:'mk1234',orderType:'翻译订单',code:'approved',time:'2026-12-11 10:00:00'},
    {orderId:'mk1234',orderType:'宣誓订单',code:'order_shipped',time:'2026-12-11 11:00:00'},
    {orderId:'mk1234',orderType:'小白本订单',code:'order_cancelled',time:'2026-12-11 12:00:00'},
    {orderId:'mk9999',orderType:'翻译订单',code:'order_cancelled',time:'2026-12-11 13:00:00'},
  ]};
  assert.deepEqual(orderMilestones(order).map(stage=>stage.records.length),[1,1,1,0]);
  assert.equal(businessOrderNumber(order),'mk1234');
});

test('北京时间自然日、周一至周日、自然月包含跨年和闰日', () => {
  assert.deepEqual(dateRange('day',new Date('2026-12-09T17:00:00Z')), {start:'2026-12-10',end:'2026-12-10'});
  assert.deepEqual(dateRange('week',new Date('2027-01-01T04:00:00Z')), {start:'2026-12-28',end:'2027-01-03'});
  assert.deepEqual(dateRange('month',new Date('2024-02-12T04:00:00Z')), {start:'2024-02-01',end:'2024-02-29'});
});

test('创建时间和事件不以付款时间或状态推断，不串入其他订单及业务事件', () => {
  const order = {id:'mk123456', orderType:'翻译订单', paidAt:'2026-12-01 08:00:00', status:'已完成', history:[
    {time:'2026-12-01 07:00:00',message:'创建订单'},
    {time:'2026-12-01 09:00:00',message:'审核通过'},
    {time:'2026-12-01 10:00:00',message:'已发货',orderId:'GZ999'},
    {time:'2026-12-01 10:00:00',message:'已发货',orderType:'公证订单'},
    {time:'2026-12-01 11:00:00',message:'订单取消失败'},
  ]};
  assert.equal(orderCreatedAt(order),'2026-11-30T23:00:00.000Z');
  assert.deepEqual(orderMilestones(order).map(s=>s.records.length),[1,1,0,0]);
  assert.equal(orderCreatedAt({paidAt:order.paidAt,status:'已完成'}),'');
  assert.deepEqual(orderMilestones({status:'已取消'}).map(s=>s.records.length),[0,0,0,0]);
});

test('结构化事件按时间排列、同一节点去重并保留实际取消记录', () => {
  const order={id:'GZ123456',orderType:'公证订单',approvedAt:'2026-12-10 12:00:00', events:[
    {code:'order_cancelled',time:'2026-12-10 13:00:00'},
    {code:'approved',time:'2026-12-10 12:00:00'},
    {code:'order_created',time:'2026-12-10 11:00:00'},
  ]};
  assert.deepEqual(orderMilestones(order).map(s=>s.records.length),[1,1,0,1]);
});
