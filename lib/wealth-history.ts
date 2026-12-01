import {rateFor,summarize,todayInLagos,type DashboardData,type DisplayCurrency,type WealthSnapshot} from "./finance";

// One observed value per Lagos calendar day, replacing the earlier check-in on
// the same day. No interpolation or retroactive reconstruction.
export function captureWealth(data:DashboardData,now=new Date(),day=todayInLagos()):DashboardData{
 if(data.holdings.some(h=>!rateFor(data.settings,h.currency)))return data;
 const history=data.wealthHistory??[];
 if(!data.holdings.length&&!history.length)return data;
 const {assets,debt,byCategory}=summarize(data);
 const point:WealthSnapshot={date:day,capturedAt:now.toISOString(),assetsNaira:assets,debtNaira:debt,usdRate:data.settings.usdRate,savingsNaira:byCategory.Savings+byCategory["Emergency fund"]};
 return {...data,wealthHistory:[...history.filter(p=>p.date!==day),point].sort((a,b)=>a.date.localeCompare(b.date)).slice(-1827)};
}
export function historyValue(point:WealthSnapshot,currency:DisplayCurrency):number|null{
 const net=point.assetsNaira-point.debtNaira;
 return currency==="NGN"?net:point.usdRate>0?Math.round(net*100/point.usdRate):null;
}
export function historySeries(data:DashboardData,currency:DisplayCurrency,days:number|null=null,today=todayInLagos()){
 const cutoff=days===null?null:new Date(Date.parse(today+"T00:00:00Z")-(days-1)*86400000).toISOString().slice(0,10);
 return (data.wealthHistory??[]).filter(p=>!cutoff||p.date>=cutoff).flatMap(p=>{const value=historyValue(p,currency);return value===null?[]:[{date:p.date,value}];});
}
