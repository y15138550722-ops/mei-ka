export const countHeaders = ['日期','待审核','认证中','已办结','已驳回'];
export function validateCountRows(rows) {
  if(!Array.isArray(rows)||!rows.length||rows.length>10000)throw Error('请导入1至10000行数据');
  const seen=new Set();
  return rows.map((row,index)=>{
    const date=String(row[0]||'').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error(`第${index+2}行日期无效，请使用YYYY-MM-DD`);
    if(seen.has(date))throw Error(`日期${date}重复`);seen.add(date);
    if(row.length!==5)throw Error(`第${index+2}行需填写5列`);
    const counts=row.slice(1).map(value=>{const text=String(value).trim();if(!/^\d+$/.test(text)||!Number.isSafeInteger(Number(text))||Number(text)>100000000)throw Error(`第${index+2}行数量必须为0至100000000的整数`);return Number(text);});
    return {date,counts};
  });
}
export function supplierTotals(orders,imported,start='',end='',getDay=o=>o.createdAt?.slice(0,10)) {
  const within=date=>(!start&&!end)||Boolean(date&&(!start||date>=start)&&(!end||date<=end));
  const scoped=orders.filter(o=>within(getDay(o)));
  const counts=countHeaders.slice(1).map(status=>scoped.filter(o=>o.status===status).length);
  let total=scoped.length;
  for(const row of imported||[]){if(!within(row.date))continue;row.counts.forEach((count,i)=>counts[i]+=count);total+=row.counts.reduce((a,b)=>a+b,0);}
  return {total,counts};
}

// Seed only empty supplier summaries; never overwrite imported figures.
export function supplementSupplierDemoCounts(state, now = new Date()) {
  let changed = false;
  const today = new Date(now.getTime() + 8 * 3600000).toISOString().slice(0,10);
  for (const [index, supplier] of (state.suppliers || []).entries()) {
    if (supplier.orderCountsDemoVersion || supplier.orderCounts?.length) continue;
    supplier.orderCounts = [0,1,3,8,16,35].map((offset, row) => ({
      date: new Date(Date.parse(today+'T00:00:00Z') - offset*86400000).toISOString().slice(0,10),
      counts: [3+index+row, 5+index*2+row, 12+index*3+row*2, 1+(index+row)%3],
    }));
    supplier.orderCountsDemoVersion = 1;
    supplier.orderCountsDemo = true;
    changed = true;
  }
  return changed;
}
