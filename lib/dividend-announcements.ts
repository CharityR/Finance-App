export type DividendAnnouncement={instrumentId:string;exDate:string;recordDate:string|null;payDate:string|null;perShareMinor:number};
const date=(v:unknown):string|null=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:null;
export function parseAnnouncements(raw:unknown):DividendAnnouncement[]{
 if(!raw||typeof raw!=="object")throw Error("Dividend data unavailable.");
 const d=raw as {success?:boolean;dividends?:unknown[]};
 if(d.success!==true||!Array.isArray(d.dividends))throw Error("Dividend data unavailable.");
 const rows=new Map<string,DividendAnnouncement>();
 for(const item of d.dividends){if(!item||typeof item!=="object")continue;const r=item as Record<string,unknown>;
 const exDate=date(r.ex_dividend_date),recordDate=date(r.record_date),payDate=date(r.pay_date);
 const perShareMinor=typeof r.dividend_per_share==="number"?Math.round(r.dividend_per_share*100):0;
 if(r.currency!=="NGN"||typeof r.symbol!=="string"||!/^[A-Z0-9][A-Z0-9.-]{0,19}$/.test(r.symbol)||!exDate||!Number.isSafeInteger(perShareMinor)||perShareMinor<=0)continue;
 const row={instrumentId:"NGX:"+r.symbol,exDate,recordDate,payDate,perShareMinor};rows.set(`${row.instrumentId}:${row.payDate??row.exDate}:${row.perShareMinor}`,row);}
 return [...rows.values()].sort((a,b)=>a.exDate.localeCompare(b.exDate));
}
