import {convertToNaira,todayInLagos,transactionNaira,type DashboardData} from "./finance";
import {investmentSummary} from "./investments";
import {positionPerformance} from "./quotes";
import {dividendReceipts} from "./experience";

export function portfolioPerformance(data:DashboardData){
  const positions=data.holdings.filter(h=>h.category==="Investments"),tracked=positions.flatMap(h=>{const p=positionPerformance(h);return p?[{h,p}]:[];});
  const invested=tracked.reduce((n,{h,p})=>n+convertToNaira(p.invested,h.currency,data.settings),0),value=tracked.reduce((n,{h,p})=>n+convertToNaira(p.value,h.currency,data.settings),0),gain=value-invested;
  return {count:tracked.length,total:positions.length,invested,value,gain,percent:invested?gain/invested*100:null};
}
export function concentration(data:DashboardData){const summary=investmentSummary(data),groups=new Map<string,{label:string,value:number}>();for(const p of [...summary.local.rows,...summary.international.rows]){const key=p.instrument?.id??(p.holding.product?`product:${p.holding.id}`:"unclassified"),g=groups.get(key)??{label:p.instrument?.symbol??(p.holding.product?p.holding.name:"Unclassified holdings"),value:0};g.value+=p.valueNaira;groups.set(key,g);}return [...groups.entries()].filter(([,g])=>g.value>0).sort(([,a],[,b])=>b.value-a.value).map(([id,g])=>({...g,id,share:summary.value?g.value/summary.value*100:0}));}
const months={monthly:[0,1,2,3,4,5,6,7,8,9,10,11],quarterly:[2,5,8,11],semiannual:[5,11],annual:[11]};
export function dividendCalendar(data:DashboardData,today=todayInLagos()){
  const [year,month]=today.split("-").map(Number),calendar=Array.from({length:12},(_,i)=>{const date=new Date(Date.UTC(year,month-1+i,1));return {key:date.toISOString().slice(0,7),month:date.getUTCMonth(),amount:0,count:0};});
  const s=investmentSummary(data),positions=[...s.local.rows,...s.international.rows];let count=0;
  for(const p of positions){const frequency=p.holding.dividendFrequency;if(p.holding.dividendSource==="finnhub"||!frequency||!p.annualDividendNaira||p.annualDividendNaira<=0)continue;const due=calendar.filter(m=>months[frequency].includes(m.month)),amount=p.annualDividendNaira,base=Math.floor(amount/due.length),remainder=amount%due.length;due.forEach((m,i)=>{m.amount+=base+(i<remainder?1:0);m.count++;});count++;}
  return {months:calendar,count,total:calendar.reduce((n,m)=>n+m.amount,0)};
}
export function monthlyDividendReceipts(data:DashboardData,year=todayInLagos().slice(0,4)){const months=Array.from({length:12},(_,i)=>({key:`${year}-${String(i+1).padStart(2,"0")}`,amount:0,count:0}));for(const t of dividendReceipts(data,year).rows){const m=months.find(m=>m.key===t.date.slice(0,7));if(m){m.amount+=transactionNaira(t);m.count++;}}return months;}
