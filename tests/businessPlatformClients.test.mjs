import { test } from 'node:test';
import assert from 'node:assert/strict';
import { business } from '../src/modules/business-platform/scripts/business.mjs';
import { contractError, MAX_CONTRACT_SIZE } from '../src/modules/business-platform/contractRules.mjs';
import { clientContracts, contractUploadDate } from '../src/modules/business-platform/contractRules.mjs';

const client = () => ({name:'测试平台',type:'平台',owner:'业务负责人',contact:'客户联系人',phone:'010-12345678',cooperationStart:'2026-12-01',cooperationEnd:'2027-12-01',contract:{id:'file-id',name:'合同.pdf',size:1024,type:'application/pdf'}});
const state = () => ({clients:[],activity:[]});

test('客户档案保存合作日期、合同和联系人；编辑保留客户编号', () => {
  const db=state(), payload=client();
  const {id}=business(db,'clients',payload);
  const code=db.clients[0].code;
  business(db,'clients',{...payload,id,owner:'新负责人',contract:{...payload.contract,id:'replacement',name:'合同.docx',type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}});
  assert.equal(db.clients.length,1);
  assert.equal(db.clients[0].code,code);
  assert.equal(db.clients[0].owner,'新负责人');
  assert.equal(db.clients[0].contracts[0].id,'replacement');
  assert.equal(db.clients[0].cooperationEnd,'2027-12-01');
});

test('必填字段、空白输入、无效或倒序日期均不能保存，失败不添加档案', () => {
  for(const key of ['name','type','owner','contact','phone','cooperationStart','cooperationEnd']) {
    const db=state();
    assert.throws(()=>business(db,'clients',{...client(),[key]:key==='contract'?null:'   '}));
    assert.equal(db.clients.length,0);
    assert.equal(db.activity.length,0);
  }
  for(const dates of [{cooperationEnd:'2026-11-30'},{cooperationStart:'2026-02-30'},{cooperationEnd:'invalid'}]) {
    assert.throws(()=>business(state(),'clients',{...client(),...dates}));
  }
  assert.doesNotThrow(()=>business(state(),'clients',{...client(),cooperationEnd:'2026-12-01'}));
});

test('合同支持PDF和Word，20MB可保存，超限、空文件、其他格式不可保存', () => {
  for(const [name,type] of [['合同.pdf','application/pdf'],['合同.DOC','application/msword'],['合同.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document']]) {
    assert.equal(contractError({name,type,size:MAX_CONTRACT_SIZE}),'');
  }
  for(const contract of [{...client().contract,size:MAX_CONTRACT_SIZE+1},{...client().contract,size:0},{...client().contract,name:'合同.exe'},{...client().contract,type:'image/png'}]) {
    assert.ok(contractError(contract));
    assert.throws(()=>business(state(),'clients',{...client(),contract}));
  }
});

test('多份合同一起保存，追加和移除后保留准确的文件列表；旧单文件可继续使用', () => {
  const db=state(),payload=client();
  const first=payload.contract,second={...first,id:'second',name:'补充协议.docx'};
  const {id}=business(db,'clients',{...payload,contracts:[first,second]});
  assert.deepEqual(clientContracts(db.clients[0]).map(file=>file.id),['file-id','second']);
  const third={...first,id:'third',name:'附件.pdf'};
  business(db,'clients',{...payload,id,contracts:[second,third]});
  assert.deepEqual(clientContracts(db.clients[0]).map(file=>file.id),['second','third']);
  assert.deepEqual(clientContracts({contract:first}),[first]);
  assert.doesNotThrow(()=>business(db,'clients',{...payload,id,contracts:[]}));
  business(db,'clients',{...payload,id,contracts:[second,third]});
  assert.throws(()=>business(db,'clients',{...payload,id,contracts:[first,first]}),/重复/);
  assert.throws(()=>business(db,'clients',{...payload,id,contracts:[first,{...second,size:MAX_CONTRACT_SIZE+1}]}),/补充协议.docx.*20MB/);
  assert.deepEqual(clientContracts(db.clients[0]).map(file=>file.id),['second','third']);
});

test('上传日期按北京时间展示，编辑保留原上传日期，历史无记录不补造日期', () => {
  const uploadedAt='2026-12-14T16:30:00Z';
  assert.equal(contractUploadDate(uploadedAt),'2026/12/15');
  assert.equal(contractUploadDate(''),'未记录');
  assert.equal(contractUploadDate('invalid'),'未记录');
  const db=state(),payload=client();
  const {id}=business(db,'clients',{...payload,contracts:[{...payload.contract,uploadedAt}]});
  business(db,'clients',{...payload,id,owner:'新负责人',contracts:db.clients[0].contracts});
  assert.equal(db.clients[0].contracts[0].uploadedAt,new Date(uploadedAt).toISOString());
  const legacy=state();
  business(legacy,'clients',payload);
  assert.equal(legacy.clients[0].contracts[0].uploadedAt,undefined);
});
