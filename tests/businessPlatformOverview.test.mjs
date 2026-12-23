import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previousPeriod, ordersInPeriod, filterOverviewOrders, overviewTotals, metricChange } from '../src/modules/business-platform/orderOverview.mjs';
import { dateRange } from '../src/modules/business-platform/orderPresentation.mjs';
import { orderTypes } from '../src/modules/business-platform/orderTypes.mjs';
import { orderStatuses, orderStatus } from '../src/modules/business-platform/orderStatus.mjs';

test('上一周期按昨日、完整上周、完整上月及自定义前一等长区间计算', () => {
  assert.deepEqual(previousPeriod('day',{start:'2027-01-01',end:'2027-01-01'}),{start:'2026-12-31',end:'2026-12-31',label:'较昨日'});
  assert.deepEqual(previousPeriod('week',{start:'2026-12-28',end:'2027-01-03'}),{start:'2026-12-21',end:'2026-12-27',label:'较上周'});
  assert.deepEqual(previousPeriod('month',{start:'2024-03-01',end:'2024-03-31'}),{start:'2024-02-01',end:'2024-02-29',label:'较上月'});
  assert.deepEqual(previousPeriod('month',{start:'2026-01-01',end:'2026-01-31'}),{start:'2025-12-01',end:'2025-12-31',label:'较上月'});
  assert.deepEqual(previousPeriod('custom',{start:'2026-12-08',end:'2026-12-10'}),{start:'2026-12-05',end:'2026-12-07',label:'较上一周期'});
  assert.equal(previousPeriod('all',{start:'',end:''}),null);
});

test('七类新增订单按北京时间下单日相加，边界、缺失时间及未知业务不串入', () => {
  const orders=orderTypes.map((orderType,i)=>({orderType,createdAt:'2026-12-09T16:00:00Z',amount:i+1,status:'待审核'}));
  orders.push(
    {orderType:'翻译订单',createdAt:'2026-12-10T15:59:59Z',amount:10,status:'已发货'},
    {orderType:'公证订单',createdAt:'2026-12-10T16:00:00Z',amount:100},
    {orderType:'未知业务',createdAt:'2026-12-10T04:00:00Z',amount:100},
    {orderType:'公证订单',paidAt:'2026-12-10T04:00:00Z',amount:100},
  );
  const selected=ordersInPeriod(orders,dateRange('day',new Date('2026-12-09T17:00:00Z')));
  assert.equal(selected.length,8);
  assert.deepEqual(overviewTotals(selected),{added:8,pending:7,producing:0,shipped:1,amount:38});
});

test('来源八种状态归为四种；已完成归已发货，已退款归已取消，统计与列表一致', () => {
  const rows=['待审核','待制作','制作中','待发货','已发货','已完成','已取消','已退款'].map(status=>({status,amount:0.1}));
  assert.deepEqual(rows.map(orderStatus),['待审核','制作中','制作中','制作中','已发货','已发货','已取消','已取消']);
  assert.deepEqual(overviewTotals(rows),{added:8,pending:1,producing:3,shipped:2,amount:0.8});
  assert.equal(rows[5].status,'已完成');
  assert.equal(rows[7].status,'已退款');
});

test('四种状态筛选与对应指标一一相等，本期和上期使用同一映射', () => {
  const sourceStatuses=['待审核','待制作','制作中','待发货','已发货','已完成','已取消','已退款'];
  const rows=sourceStatuses.flatMap((status,index)=>[
    {id:'mk'+index,orderType:'翻译订单',status,amount:10,createdAt:'2026-12-10 09:00:00'},
    {id:'mk'+(index+10),orderType:'翻译订单',status,amount:5,createdAt:'2026-12-09 09:00:00'},
  ]);
  const range={start:'2026-12-10',end:'2026-12-10'};
  const keys={'待审核':'pending','制作中':'producing','已发货':'shipped'};
  for(const status of orderStatuses) {
    const current=filterOverviewOrders(rows,{...range,status});
    const previous=filterOverviewOrders(rows,{...previousPeriod('day',range),status});
    assert.ok(current.every(row=>orderStatus(row)===status));
    assert.equal(current.length,previous.length);
    const totals=overviewTotals(current);
    assert.equal(totals.added,current.length);
    if(keys[status]) assert.equal(totals[keys[status]],current.length);
    else assert.deepEqual(totals,{added:2,pending:0,producing:0,shipped:0,amount:20});
  }
});

test('上期涨跌、持平、基数为零及没有上期记录均不产生无穷百分比', () => {
  assert.deepEqual(metricChange(15,10,true),{text:'↑ +50.0%',direction:'up'});
  assert.deepEqual(metricChange(0,10,true),{text:'↓ -100.0%',direction:'down'});
  assert.deepEqual(metricChange(0,0,true),{text:'持平 0.0%',direction:'flat'});
  assert.deepEqual(metricChange(5,0,true),{text:'上期为 0',direction:'unavailable'});
  assert.deepEqual(metricChange(5,0,false),{text:'无上期数据',direction:'unavailable'});
});

test('五项指标与列表共同使用类型、编号、来源、产品及状态，上期只替换日期', () => {
  const orders=[
    {id:'mk1001',orderType:'翻译订单',sourcePlatform:'ctrip',product:'驾照翻译',status:'待审核',amount:100,createdAt:'2026-12-10 09:00:00'},
    {id:'mk1002',orderType:'翻译订单',sourcePlatform:'ctrip',product:'驾照翻译',status:'待审核',amount:60,createdAt:'2026-12-09 09:00:00'},
    {id:'mk1003',orderType:'翻译订单',sourcePlatform:'klook',product:'驾照翻译',status:'待审核',amount:200,createdAt:'2026-12-09 09:00:00'},
    {id:'GZ1004',orderType:'公证订单',sourcePlatform:'taobao',product:'公证',status:'已发货',amount:300,createdAt:'2026-12-10 09:00:00'},
    {id:'mk1005',orderType:'翻译订单',sourcePlatform:'ctrip',product:'驾照翻译',status:'已发货',amount:400,createdAt:'2026-12-10 09:00:00'},
    {id:'mk1006',orderType:'翻译订单',sourcePlatform:'ctrip',product:'认证翻译',status:'待审核',amount:500,createdAt:'2026-12-10 09:00:00'},
  ];
  const filters={start:'2026-12-10',end:'2026-12-10',q:'MK100',orderType:'小白本订单',platform:'ctrip',product:'驾照翻译',status:'待审核'};
  const current=overviewTotals(filterOverviewOrders(orders,filters));
  const previous=overviewTotals(filterOverviewOrders(orders,{...filters,...previousPeriod('day',filters)}));
  assert.deepEqual(current,{added:1,pending:1,producing:0,shipped:0,amount:100});
  assert.deepEqual(previous,{added:1,pending:1,producing:0,shipped:0,amount:60});
  assert.equal(filterOverviewOrders(orders,{...filters,q:'GZ1004'}).length,0);
  assert.equal(filterOverviewOrders(orders,{...filters,orderType:'公证订单'}).length,0);
});

test('小白本与宣誓互斥拆分，旧翻译记录的合计、金额和上期筛选一致', () => {
  const orders=['2026-12-10','2026-12-09'].flatMap(day=>[
    {id:'mk'+day.replaceAll('-','')+'1',orderType:'翻译订单',product:'驾照翻译国际认证件（小白本）',sourcePlatform:'ctrip',amount:100,status:'待审核',createdAt:day+' 09:00:00'},
    {id:'mk'+day.replaceAll('-','')+'2',orderType:'翻译订单',product:'法语宣誓翻译（电子版）',sourcePlatform:'klook',amount:200,status:'已完成',createdAt:day+' 10:00:00'},
    {id:'mk'+day.replaceAll('-','')+'3',orderType:'翻译订单',product:'NZTA 新西兰认证（电子版）',sourcePlatform:'direct',amount:300,status:'制作中',createdAt:day+' 11:00:00'},
  ]);
  const range={start:'2026-12-10',end:'2026-12-10'};
  const all=filterOverviewOrders(orders,range);
  const smallbook=filterOverviewOrders(orders,{...range,orderType:'小白本订单'});
  const sworn=filterOverviewOrders(orders,{...range,orderType:'宣誓订单'});
  assert.deepEqual(overviewTotals(smallbook),{added:1,pending:1,producing:0,shipped:0,amount:100});
  assert.deepEqual(overviewTotals(sworn),{added:2,pending:0,producing:1,shipped:1,amount:500});
  assert.equal(smallbook.length+sworn.length,all.length);
  assert.equal(overviewTotals(smallbook).amount+overviewTotals(sworn).amount,overviewTotals(all).amount);
  const previous=filterOverviewOrders(orders,{...previousPeriod('day',range),orderType:'宣誓订单',platform:'klook'});
  assert.equal(previous.length,1);
  assert.equal(previous[0].product,'法语宣誓翻译（电子版）');
});
