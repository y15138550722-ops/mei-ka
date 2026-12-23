import {test} from 'node:test';
import assert from 'node:assert/strict';
import {supplementClientDirectory,filterClients} from '../src/modules/business-platform/clientDirectory.mjs';
import {business} from '../src/modules/business-platform/scripts/business.mjs';

test('旧客户归为平台，纳入合作车行和代理商，自营及大客户不误归类',()=>{
 const db={clients:[{id:'platform',name:'携程',contract:{id:'keep'}}],partners:[{id:'car',name:'AVIS',type:'车行',phone:'123'},{id:'other',type:'大客户'}]};
 const users=[{id:'agent',nickname:'代理商A',level:'一级代理商',phone:'456'},{id:'self',level:'自营'}];
 assert.equal(supplementClientDirectory(db,users),true);
 assert.deepEqual(db.clients.map(c=>c.type),['平台','合作车行','代理商']);
 assert.equal(db.clients[1].sourcePartnerId,'car');
 assert.equal(db.clients[2].sourceUserId,'agent');
 assert.equal(db.clients[2].phone,'456');
 db.clients[1].owner='已编辑负责人';db.clients[1].cooperationEnd='2027-01-01';
 assert.equal(supplementClientDirectory(db,users),false);
 assert.equal(db.clients.length,3);
 assert.equal(db.clients[1].owner,'已编辑负责人');
 assert.equal(db.clients[1].cooperationEnd,'2027-01-01');
 assert.deepEqual(db.clients[0].contract,{id:'keep'});
});

test('类型筛选与关键词组合，重置后显示全部客户',()=>{
 const clients=[{type:'平台',name:'Trip',owner:'王经理'},{type:'合作车行',name:'AVIS',owner:'王经理'},{type:'代理商',name:'旅行社',owner:'李经理'}];
 assert.equal(filterClients(clients).length,3);
 assert.deepEqual(filterClients(clients,{clientType:'合作车行',q:'王'}),[clients[1]]);
 assert.equal(filterClients(clients,{clientType:'代理商',q:'王'}).length,0);
 assert.deepEqual(filterClients(clients,{q:' trip '}),[clients[0]]);
});

test('三类客户均可保存类型，同类型重名拦截，不同类型可同名',()=>{
 const db={clients:[],activity:[]};
 const record={name:'同名企业',owner:'负责人',contact:'客户',phone:'123',cooperationStart:'2026-01-01',cooperationEnd:'2027-01-01',contract:{id:'file',name:'合同.pdf',size:1024}};
 for(const type of ['平台','合作车行','代理商'])business(db,'clients',{...record,type});
 assert.equal(db.clients.length,3);
 assert.throws(()=>business(db,'clients',{...record,type:'代理商'}),/同类型/);
 assert.throws(()=>business(db,'clients',{...record,type:'未知类型'}),/客户类型/);
});

test('按类型选择已有客户后更新原档案，不新增重复记录或允许类型错配',()=>{
 const record={id:'existing',type:'合作车行',name:'AVIS',owner:'负责人',contact:'客户',phone:'123',cooperationStart:'2026-01-01',cooperationEnd:'2027-01-01',contracts:[{id:'file',name:'合同.pdf',size:1024}]};
 const db={clients:[structuredClone(record)],activity:[]};
 business(db,'clients',{...record,directoryClientId:record.id,owner:'新负责人'});
 assert.equal(db.clients.length,1);
 assert.equal(db.clients[0].owner,'新负责人');
 assert.throws(()=>business(db,'clients',{...record,directoryClientId:record.id,type:'代理商'}),/不匹配/);
 assert.throws(()=>business(db,'clients',{...record,directoryClientId:'missing'}),/不匹配/);
 assert.equal(db.clients[0].type,'合作车行');
});
