// Only supplement untouched seed records. Edited and newly created clients keep their data.
const demoContacts = {
  'CLIENT-ctrip': ['陈敏', '王晓琳', '13800000001'],
  'CLIENT-klook': ['李杰', '林嘉怡', '13800000002'],
  'CLIENT-taobao': ['张婷', '刘洋', '13800000003'],
  'CLIENT-alipay': ['赵磊', '周静', '13800000004'],
  'CLIENT-hello': ['孙悦', '吴昊', '13800000005'],
  'CLIENT-tongcheng': ['徐晨', '郑欣', '13800000006'],
};

export function supplementDemoClients(state) {
  if (state.demoClientVersion >= 1) return false;
  for (const client of state.clients || []) {
    const contact = demoContacts[client.id];
    if (!contact || client.owner || client.contact || client.phone ||
        client.remark !== '文档初始平台客户，联系方式待补充') continue;
    [client.owner, client.contact, client.phone] = contact;
    client.remark = '平台客户演示档案，姓名及联系方式仅供页面演示';
    client.demo = true;
  }
  state.demoClientVersion = 1;
  return true;
}
