import {convertToNaira,rateFor,type DashboardData} from "./finance";
import {investmentSummary} from "./investments";
import {productMetrics} from "./products";
import {positionPerformance} from "./quotes";
import {concentration} from "./portfolio";

export function investmentIntelligence(data:DashboardData){
 const s=data.settings,summary=investmentSummary(data),positions=[...summary.local.rows,...summary.international.rows];
 const missingRate=positions.some(p=>!rateFor(s,p.holding.currency));
 const costRows=positions.flatMap(p=>{
   const h=p.holding,perf=positionPerformance(h);
   if(h.quoteSource==="sample")return [];
   const cost=perf?.invested??h.product?.principalMinor;
   if(cost==null||cost<=0||!rateFor(s,h.currency))return [];
   const invested=convertToNaira(cost,h.currency,s),value=p.valueNaira;
   return [{id:h.instrumentId??h.id,label:p.instrument?.symbol??h.name,invested,value,gain:value-invested}];
 });
 const grouped=new Map<string,{id:string;label:string;invested:number;value:number;gain:number}>();
 for(const p of costRows){const prev=grouped.get(p.id);grouped.set(p.id,prev?{...prev,invested:prev.invested+p.invested,value:prev.value+p.value,gain:prev.gain+p.gain}:p);}
 const ranked=[...grouped.values()].sort((a,b)=>b.gain-a.gain);
 const invested=costRows.reduce((n,p)=>n+p.invested,0),value=costRows.reduce((n,p)=>n+p.value,0);
 const incomeRows=positions.flatMap(p=>{
   const h=p.holding,m=h.product?productMetrics(h.product,h.amountMinor):null;
   const estimate=p.annualDividendMinor??m?.annualIncome??null;
   return estimate===null||!rateFor(s,h.currency)?[]:[{id:h.id,value:convertToNaira(estimate,h.currency,s)}];
 });
 const income=incomeRows.reduce((n,p)=>n+p.value,0);
 const largest=concentration(data)[0]??null;
 return {missingRate,positionCount:positions.length,costCount:costRows.length,invested,value,gain:value-invested,ranked,largest,
   income,incomeCount:incomeRows.length,coverage:summary.value>0?value/summary.value*100:null};
}
