export const countHeaders: string[];
export function validateCountRows(rows: unknown[][]): {date:string;counts:number[]}[];
export function supplierTotals(orders:any[], imported:any[], start?:string,end?:string,getDay?:(order:any)=>string):{total:number;counts:number[]};
export function supplementSupplierDemoCounts(state:any,now?:Date):boolean;
