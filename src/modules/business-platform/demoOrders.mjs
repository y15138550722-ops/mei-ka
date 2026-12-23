import { beijingDay, dateRange, orderCreatedAt, timestamp } from './orderPresentation.mjs';
import { orderType, orderTypes, translationOrderTypes } from './orderTypes.mjs';

export const hongKongLanguages = ['西班牙语', '法语', '意大利语', '英语'];
const hongKongProducts = hongKongLanguages.map(language => `香港公证件（${language}）`);
export const domesticLicenseProducts = ['换国内驾照翻译件-纸质', '换国内驾照翻译件-卡式-小语种', '换国内驾照翻译件-卡式-常用语种', '陪同换证'];
export const domesticLicenseProcessingTypes = ['加急办理', '普通办理'];
export const entryCardCountries = ['泰国', '日本', '马来西亚', '新加坡', '韩国'];
export const entryCardProducts = entryCardCountries.map(country => `${country}电子入境卡`);
export const entryCardProcessingTypes = ['正常服务', '加急服务'];

// Explicitly simulated times for local prototype review, never production backfill.
export function supplementDemoOrders(state, now = new Date()) {
  let changed = false;
  if ((state.demoOrderSampleVersion || 0) < 4) {
    if ((state.demoOrderSampleVersion || 0) < 1) supplementInitialDemoOrders(state, now);
    if ((state.demoOrderSampleVersion || 0) < 2) supplementVariedDemoOrders(state, now);
    if ((state.demoOrderSampleVersion || 0) < 3) supplementVariedDemoOrders(state, now, true);
    state.orders.filter(order => order.demo && order.demoSampleBatch === 3).forEach((order, index) => {
      order.language = hongKongLanguages[index % hongKongLanguages.length];
      order.product = `香港公证件（${order.language}）`;
    });
    const obsolete = ['香港当地语言公证件', '香港公证件（英文）', '香港公证件（繁体中文）'];
    state.products = [...new Set([
      ...state.products.filter(product => !obsolete.includes(product) || state.orders.some(order => order.product === product)),
      ...state.orders.map(order => order.product).filter(Boolean),
      ...hongKongProducts,
    ])];
    state.demoOrderSampleVersion = 4;
    changed = true;
  }
  if ((state.demoOrderSampleVersion || 0) < 5) {
    for (const [type, products] of [
      ['换国内驾照翻译件订单', domesticLicenseProducts],
      ['入境卡订单', entryCardProducts],
    ]) {
      state.orders.filter(order => order.demo && orderType(order) === type).forEach((order, index) => {
        if (type === '入境卡订单' || !products.includes(order.product)) order.product = products[index % products.length];
        const urgent = /加急|特急/.test(order.type || '');
        order.type = type === '换国内驾照翻译件订单' && order.product === '陪同换证' ? '' : type === '入境卡订单'
          ? entryCardProcessingTypes[urgent ? 1 : 0]
          : domesticLicenseProcessingTypes[urgent ? 0 : 1];
      });
    }
    const products = [...domesticLicenseProducts, ...entryCardProducts];
    state.products = [...new Set([
      ...state.products.filter(product => !/换国内驾照翻译件|入境卡/.test(product) ||
        products.includes(product) || state.orders.some(order => order.product === product)),
      ...state.orders.map(order => order.product).filter(Boolean),
      ...products,
    ])];
    state.demoOrderSampleVersion = 5;
    changed = true;
  }
  // Keep a default "today" view useful across calendar days without moving
  // historical orders. Only fill categories with no demo orders today.
  const today = beijingDay(now.toISOString());
  const missing = orderTypes.filter(type => !state.orders.some(order => order.demo && orderType(order) === type && beijingDay(orderCreatedAt(order)) === today));
  if (missing.length) {
    supplementVariedDemoOrders(state, now, false, true, missing);
    if (missing.includes('香港公证件订单')) supplementVariedDemoOrders(state, now, true, true, missing);
    changed = true;
  }
  return changed;
}

function supplementInitialDemoOrders(state, now) {
  for (const order of state.orders) {
    if (!order.demo || orderCreatedAt(order)) continue;
    const paidAt = timestamp(order.paidAt);
    if (!paidAt) continue;
    order.createdAt = new Date(Date.parse(paidAt) - 10 * 60_000).toISOString();
    order.demoCreatedAt = true;
  }

  const today = beijingDay(now.toISOString());
  const groups = [
    ['翻译订单', 'mk', '驾照翻译国际认证件（小白本）', ['正常办理-普通配送', '优先办理-加急配送', '特急办理'], 258],
    ['公证订单', 'GZ', '公证海牙双号', ['正常办理', '加急办理', '正常办理'], 1340],
    ['IDP订单', 'IDP', 'IDD国际驾照', ['一年有效期', '三年有效期', '一年有效期'], 398],
    ['换国内驾照翻译件订单', 'HZ', domesticLicenseProducts[0], ['普通办理', '加急办理', '普通办理'], 280],
    ['入境卡订单', 'EC', entryCardProducts[0], ['正常服务', '加急服务', '正常服务'], 69],
  ];
  const additions = [];
  groups.forEach(([orderType, prefix, product, types, amount], group) => {
    for (let index = 0; index < 3; index++) {
      const base = new Date(`${today}T09:00:00+08:00`);
      base.setUTCDate(base.getUTCDate() - index);
      base.setUTCMinutes(group * 10);
      const createdAt = base.toISOString();
      const at = minutes => new Date(base.getTime() + minutes * 60_000).toISOString();
      const number = prefix + today.replaceAll('-', '') + (9001 + group * 3 + index);
      const sourcePlatform = group === 0 ? ['ctrip', 'klook', 'direct'][index] : 'direct';
      const status = ['待审核', '已完成', '已取消'][index];
      const id = 'DEMO' + today.replaceAll('-', '') + (9001 + group * 3 + index);
      const history = [{ code: 'order_created', time: createdAt, message: '创建订单', actor: '演示账号', orderId: id, orderType }];
      if (index === 1) history.push(
        { code: 'approved', time: at(30), message: '审核通过', actor: '演示审核员', orderId: id, orderType },
        { code: 'order_shipped', time: at(90), message: '已发货', actor: '演示操作员', orderId: id, orderType },
      );
      if (index === 2) history.push({ code: 'order_cancelled', time: at(45), message: '订单取消', actor: '演示账号', orderId: id, orderType });
      additions.push({
        id, businessOrderNo: number, externalId: 'SAMPLE-' + number, orderType, product,
        type: types[index], amount, status, createdAt, paidAt: at(5), demo: true,
        demoCreatedAt: true, demoSample: true, sourcePlatform, channel: sourcePlatform,
        clientId: sourcePlatform === 'direct' ? '' : 'CLIENT-' + sourcePlatform,
        customer: '演示账号', partnerId: '', applicant: '', refund: 0, fee: 0,
        settled: false, remark: '本地模拟订单，用于五类订单与时间筛选演示', history,
      });
    }
  });
  const existing = new Set(state.orders.map(order => order.id));
  state.orders.unshift(...additions.filter(order => !existing.has(order.id)));
  state.products = [...new Set([...state.products, ...additions.map(order => order.product)])];
  state.demoOrderSampleVersion = 1;
  return true;
}

function supplementVariedDemoOrders(state, now, hongKongOnly = false, todayOnly = false, selectedTypes = null) {
  state.platforms ||= [];
  for (const [id, name, short, color] of [
    ['website','美卡官网','官','#6b7ac7'], ['wechat','微信小程序','微','#51a57f'],
    ['fliggy','飞猪','飞','#e7b43b'], ['douyin','抖音','抖','#696d83'], ['offline','线下录单','线','#b98a64'],
  ]) {
    if (!state.platforms.some(platform => platform.id === id)) state.platforms.push({
      id, name, short, color, fee: 0, enabled: true, configured: false,
      status: '手工录入', lastSync: null, note: '演示订单来源，未执行生产接口接入', demo: true,
    });
  }

  const groups = hongKongOnly ? [
    ['香港公证件订单','XGGZ',hongKongProducts,[''],680],
  ] : [
    ['小白本订单','mk',['驾照翻译国际认证件（小白本）'],['正常办理-普通配送','优先办理-加急配送','特急办理'],258],
    ['公证订单','GZ',['公证海牙双号','公证海牙单号','驾照公证'],['正常办理','加急办理','特急办理'],980],
    ['IDP订单','IDP',['IDD国际驾照'],['一年有效期','三年有效期','五年有效期'],398],
    ['换国内驾照翻译件订单','HZ',domesticLicenseProducts,domesticLicenseProcessingTypes,280],
    ['入境卡订单','EC',entryCardProducts,entryCardProcessingTypes,69],
    ['宣誓订单','mk',['德语宣誓翻译（原件）','法语宣誓翻译（电子版）','NZTA 新西兰认证（电子版）','NAATI 澳大利亚认证（电子版）'],['正常办理','加急办理','特急办理'],398],
  ];
  const translationSources=['ctrip','klook','taobao','alipay','hello','tongcheng','direct','website','wechat','fliggy'];
  const otherSources=['taobao','alipay','hello','tongcheng','direct','website','wechat','fliggy','douyin','offline'];
  const statuses=['待审核','待制作','制作中','待发货','已发货','已完成','已取消','已退款','待审核','已发货'];
  const today=beijingDay(now.toISOString());
  const dayBefore=days=>new Date(Date.parse(today+'T00:00:00Z')-days*86_400_000).toISOString().slice(0,10);
  const weekStart=dateRange('week',now).start;
  const lastWeek=new Date(Date.parse(weekStart+'T00:00:00Z')-3*86_400_000).toISOString().slice(0,10);
  const monthStart=dateRange('month',now).start;
  const lastMonth=new Date(Date.parse(monthStart+'T00:00:00Z')-8*86_400_000).toISOString().slice(0,10);
  const additions=[];
  groups.forEach(([orderType,prefix,products,types,baseAmount],position)=>{
    if (selectedTypes && !selectedTypes.includes(orderType)) return;
    // Preserve the serial slots already used by the original six categories.
    const group = hongKongOnly ? 5 : position === 5 ? 6 : position;
    for(let index=0;index<10;index++) {
      const day=todayOnly?today:index<6?today:index<8?dayBefore(1):index===8?lastWeek:lastMonth;
      const base=new Date(day+'T08:00:00+08:00');
      base.setUTCMinutes(base.getUTCMinutes()+index*30+group*7);
      const at=minutes=>new Date(base.getTime()+minutes*60_000).toISOString();
      const serial=(todayOnly?20001:10001)+group*10+index;
      const id='DEMO'+today.replaceAll('-','')+serial;
      const number=prefix+today.replaceAll('-','')+serial;
      const status=statuses[index],sourcePlatform=(translationOrderTypes.includes(orderType)?translationSources:otherSources)[index];
      const amount=baseAmount+index*10+group;
      const history=[{code:'order_created',time:at(0),message:'创建订单',actor:'演示账号',orderId:id,orderType}];
      if(['待制作','制作中','待发货','已发货','已完成','已退款'].includes(status)) history.push({code:'approved',time:at(10),message:'审核通过',actor:'演示审核员',orderId:id,orderType});
      if(['已发货','已完成'].includes(status)) history.push({code:'order_shipped',time:at(30),message:'已发货',actor:'演示操作员',orderId:id,orderType});
      if(['已取消','已退款'].includes(status)) history.push({code:'order_cancelled',time:at(30),message:'订单取消',actor:'演示账号',orderId:id,orderType});
      additions.push({
        id,businessOrderNo:number,externalId:'SAMPLE-'+number,orderType,
        product:products[index%products.length],
        type:orderType==='换国内驾照翻译件订单' && products[index%products.length]==='陪同换证'?'':types[(orderType==='换国内驾照翻译件订单'?Math.floor(index/products.length):index)%types.length],amount,status,
        ...(hongKongOnly?{language:hongKongLanguages[index%hongKongLanguages.length]}:{}),
        createdAt:at(0),paidAt:at(3),sourcePlatform,channel:sourcePlatform,
        clientId:state.clients?.find(client=>client.id==='CLIENT-'+sourcePlatform)?.id||'',
        customer:'演示账号',partnerId:'',applicant:'',refund:status==='已退款'?amount:0,fee:0,settled:false,
        demo:true,demoCreatedAt:true,demoSample:true,demoSampleBatch:todayOnly?'daily':hongKongOnly?3:2,
        remark:'本地模拟订单，覆盖十种来源及八种订单状态',history,
      });
    }
  });
  const existing=new Set(state.orders.map(order=>order.id));
  state.orders.unshift(...additions.filter(order=>!existing.has(order.id)));
  state.products=[...new Set([...state.products,...additions.map(order=>order.product)])];
}
