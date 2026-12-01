import {convertToNaira,monthSummary,rateFor,summarize,type DashboardData} from "./finance";
import {previousMonth} from "./experience";

export function financialResilience(data:DashboardData,today?:string){
 const s=data.settings,missingRate=data.holdings.some(h=>!rateFor(s,h.currency));
 const {assets,debt,byCategory}=summarize(data);
 const flexible=data.holdings.filter(h=>h.category==="Savings"&&h.product?.type!=="locked-savings").reduce((n,h)=>n+convertToNaira(h.amountMinor,h.currency,s),0);
 const cash=byCategory.Cash,emergency=byCategory["Emergency fund"],available=cash+flexible;
 const month=previousMonth(today),expenses=monthSummary(data,month).expense;
 return {missingRate,available,cash,flexible,emergency,debt,assets,month,expenses,
   coverage:!missingRate&&expenses>0&&data.holdings.some(h=>h.category==="Emergency fund")?emergency/expenses:null,
   debtShare:!missingRate&&assets>0&&data.holdings.some(h=>h.category==="Debt")?debt/assets*100:null};
}
