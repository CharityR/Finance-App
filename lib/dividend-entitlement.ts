import type {DashboardData} from "./finance";
import type {DividendAnnouncement} from "./dividend-announcements";
export type DividendDraft={key:string;symbol:string;amountMinor:number;netMinor:number;withholdingMinor:number;payDate:string;unitsMicros:number};
export function dividendDraft(a:DividendAnnouncement,data:DashboardData):DividendDraft|null{
 if(!a.payDate)return null;
 const holdings=data.holdings.filter(h=>h.instrumentId===a.instrumentId&&h.unitsMicros!=null);
 const trades=(data.investmentTrades??[]).filter(t=>t.instrumentId===a.instrumentId);
 if(!holdings.length)return null;
 // Reverse recorded trades on or after the ex-date to estimate units held before it.
 let units=holdings.reduce((n,h)=>n+(h.unitsMicros??0),0);
 for(const t of trades.filter(t=>t.date>=a.exDate))units+=t.side==="sell"?t.unitsMicros:-t.unitsMicros;
 if(!Number.isSafeInteger(units)||units<=0)return null;
 const amountMinor=Math.round(units*a.perShareMinor/1_000_000);
 if(!Number.isSafeInteger(amountMinor)||amountMinor<=0)return null;
 const withholdingMinor=Math.round(amountMinor/10);
 return {key:a.instrumentId+":"+a.payDate+":"+a.perShareMinor,symbol:a.instrumentId.slice(4),amountMinor,netMinor:amountMinor-withholdingMinor,withholdingMinor,payDate:a.payDate,unitsMicros:units};
}
