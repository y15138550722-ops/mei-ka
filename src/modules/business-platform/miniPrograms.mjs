export const miniPrograms = [
 {platform:'微信',name:'驾驶证翻译认证服务-德耀'},
 {platform:'微信',name:'驾照翻译认证服务-Mculture'},
 {platform:'支付宝',name:'国际驾照翻译件-德耀'},
 {platform:'支付宝',name:'国际驾照认证-Mculture官方'},
].map(item=>({...item,id:`${item.platform} · ${item.name}`}));
