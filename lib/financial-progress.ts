import type {DashboardData,Currency} from "./finance";
export function financialProgress(data:DashboardData,bounds:{from:string;to:string}){
 const inRange=(d:string)=>(!bounds.from||d>=bounds.from)&&(!bounds.to||d<=bounds.to);
 const rate=(c:Currency)=>c==="NGN"?100:c==="USD"?data.settings.usdRate:c==="GBP"?data.settings.gbpRate:data.settings.eurRate;
 let income=0,expense=0,savings=0,investments=0,savingCount=0,investmentCount=0,estimated=false,incomplete=false;
 for(const t of data.transactions.filter(t=>inRange(t.date))){const n=Math.round(t.amountMinor*t.rateMinor/100);if(t.type==="income")income+=n;else expense+=n;}
 const convert=(n:number,c:Currency,r?:number)=>{if(c==="NGN")return n;const actual=r||rate(c);if(!actual){incomplete=true;return 0;}if(!r)estimated=true;return Math.round(n*actual/100);};
 const saved=(c:string|undefined)=>c==="Savings"||c==="Emergency fund";
 for(const m of (data.moneyMovements??[]).filter(m=>inRange(m.date)&&m.kind==="transfer")){const from=m.fromCategory??data.holdings.find(h=>h.id===m.fromId)?.category,to=m.toCategory??data.holdings.find(h=>h.id===m.toId)?.category;if(!from||!to){incomplete=true;continue;}if(saved(from)===saved(to))continue;savingCount++;if(saved(to))savings+=convert(m.toMinor,m.toCurrency,m.toRateMinor);else savings-=convert(m.fromMinor,m.fromCurrency,m.fromRateMinor);}
 for(const t of (data.investmentTrades??[]).filter(t=>inRange(t.date)&&t.side!=="reinvest")){investmentCount++;investments+=convert(t.side==="sell"?-(t.grossMinor-t.feesMinor):t.grossMinor+t.feesMinor,t.currency,t.rateMinor);}
 const ratio=(n:number)=>income>0?Math.round(n/income*1000)/10:null;
 return {income,expense,savings,investments,savingCount,investmentCount,estimated,incomplete,spendingRate:ratio(expense),savingRate:savingCount?ratio(savings):null,investmentRate:investmentCount?ratio(investments):null,surplusRate:ratio(income-expense),spendToInvest:investments>0?expense/investments:null};
}
