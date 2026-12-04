import {financialProgress} from "./financial-progress";
import {PRODUCT_LABELS} from "./products";
import {convertToNaira,displayValue,money,rateFor,monthSummary,progress,summarize,todayInLagos,transactionNaira,type Category,type DashboardData,type Holding,type Transaction} from "./finance";
import {investmentGoalValue,investmentSummary} from "./investments";
export type Page="home"|"money"|"invest"|"goals";
export type MoneyView="balances"|"activity"|"budget";
export type InvestView="portfolio"|"diversification"|"dividends";
export type BalanceScope="everything"|"assets"|"debts";
export type AssetCategory=Exclude<Category,"Debt">|"all";
export const DIVIDEND_LOCAL="Example Nigerian dividend";
export const DIVIDEND_INTERNATIONAL="Example international dividend";
export const isDividendReceipt=(t:Transaction)=>t.type==="income"&&t.category==="Investment income"&&(t.name===DIVIDEND_LOCAL||t.name===DIVIDEND_INTERNATIONAL);

export function filterBalances(data:DashboardData,scope:BalanceScope,category:AssetCategory,query:string){
  const needle=query.trim().toLowerCase();
  const rows=data.holdings.filter(h=>{
    const matchesScope=scope==="everything"||(scope==="assets"?h.category!=="Debt":h.category==="Debt");
    const matchesCategory=scope!=="assets"||category==="all"||h.category===category;
    return matchesScope&&matchesCategory&&(!needle||`${h.name} ${h.category} ${h.currency}`.toLowerCase().includes(needle));
  });
  const total=rows.reduce((n,h)=>n+convertToNaira(h.amountMinor,h.currency,data.settings)*(scope==="everything"&&h.category==="Debt"?-1:1),0);
  return {rows,total,label:scope==="everything"?"Net value":scope==="debts"?"Total amount owed":category==="all"?"Total assets":`Total ${category.toLowerCase()}`};
}
export function dividendReceipts(data:DashboardData,year:string|null=todayInLagos().slice(0,4)){
  const rows=data.transactions.filter(t=>(!year||t.date.startsWith(`${year}-`))&&isDividendReceipt(t)).sort((a,b)=>b.date.localeCompare(a.date));
  const local=rows.filter(t=>t.name===DIVIDEND_LOCAL).reduce((n,t)=>n+transactionNaira(t),0);
  const international=rows.filter(t=>t.name===DIVIDEND_INTERNATIONAL).reduce((n,t)=>n+transactionNaira(t),0);
  return {rows,local,international,total:local+international};
}
export function previousMonth(today=todayInLagos()){
  const [year,month]=today.split("-").map(Number);
  return new Date(Date.UTC(year,month-2,1)).toISOString().slice(0,7);
}
export function allGoals(data:DashboardData){
  const s=data.settings,t=summarize(data),i=investmentSummary(data),year=todayInLagos().slice(0,4);
  return [
    {key:"savings",title:"Savings",description:"Build your savings",icon:"wallet",color:"savings",group:"money",market:null,currency:"NGN" as const,current:t.byCategory.Savings,target:s.savingsGoal},
    {key:"emergency",title:"Emergency fund",description:"Be ready for the unexpected",icon:"shield",color:"emergency",group:"money",market:null,currency:"NGN" as const,current:t.byCategory["Emergency fund"],target:s.emergencyGoal},
    {key:"yearly",title:"Net worth",description:"Grow your overall wealth",icon:"target",color:"yearly",group:"money",market:null,currency:"NGN" as const,current:t.netWorth,target:s.yearlyGoal},
    {key:"localInvest",title:"Local portfolio",description:"Nigerian investment value",icon:"chart",color:"savings",group:"invest",market:"Nigeria",currency:"NGN" as const,current:i.local.value,target:s.localInvestmentGoal},
    {key:"localDividend",title:"Local dividend income",description:"Estimated annual dividends",icon:"income",color:"emergency",group:"invest",market:"Nigeria",currency:"NGN" as const,current:i.local.forecastCount?i.local.dividends:null,target:s.localDividendGoal},
    {key:"intlInvest",title:"International portfolio",description:"Overseas investment value",icon:"chart",color:"savings",group:"invest",market:"International",currency:"USD" as const,current:investmentGoalValue(i.international.value,"international",s),target:s.internationalInvestmentGoal},
    {key:"intlDividend",title:"International dividend income",description:"Estimated annual dividends",icon:"income",color:"emergency",group:"invest",market:"International",currency:"USD" as const,current:i.international.forecastCount?investmentGoalValue(i.international.dividends,"international",s):null,target:s.internationalDividendGoal},
  ];
}
export type MoneyGoal=ReturnType<typeof allGoals>[number];
export function goalCounts(data:DashboardData){const active=allGoals(data).filter(g=>g.target>0);return {active:active.length,complete:active.filter(g=>g.current!==null&&progress(g.current,g.target).reached).length};}
export function usefulInsight(data:DashboardData,hidden=false,today=todayInLagos()){
  const t=summarize(data),s=data.settings,lastMonth=previousMonth(today),monthly=monthSummary(data,lastMonth);
  const fmt=(n:number)=>money(displayValue(n,s),s.displayCurrency);
  const pct=(n:number)=>Math.round(n*100);
  if(data.holdings.some(h=>!rateFor(s,h.currency)))return {kind:"settings" as const,title:"Some balances need an exchange rate",description:"Your combined totals may be incomplete until every recorded currency has a reference rate.",icon:"info",action:"Review exchange rates",label:"Data check"};
  if(!data.holdings.length&&!data.transactions.length)return {kind:"holding" as const,title:"Build your financial picture",description:"Add what you own or owe to unlock insights based on your own numbers.",icon:"wallet",action:"Add your first record",label:"Get started"};
  if(hidden)return {kind:"money" as const,title:"Your financial insight is hidden",description:"Show your balances to see what your recorded finances reveal.",icon:"hidden",action:"Show insight",label:"Private view"};
  if(t.debt>0&&t.debt>=t.assets)return {kind:"debt" as const,title:t.debt>t.assets?"Recorded debts exceed your assets":"Recorded debts equal your assets",description:`You have ${fmt(t.debt)} in recorded debt and ${fmt(t.assets)} in recorded assets. Review your obligations and their repayment terms.`,icon:"debt",action:"Review debts",label:"Your financial picture"};
  const due=data.holdings.flatMap(h=>{const date=h.product?.maturityDate;if(!date)return [];const days=Math.round((Date.parse(date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);return days>=-7&&days<=7?[{holding:h,days,date}]:[];}).sort((a,b)=>Math.abs(a.days)-Math.abs(b.days))[0];
  if(due){const name=PRODUCT_LABELS[due.holding.product!.type],when=due.days===0?"today":due.days>0?`in ${due.days} ${due.days===1?"day":"days"}`:`${-due.days} ${due.days===-1?"day":"days"} ago`;return {kind:"maturity" as const,holding:due.holding,title:`${name} ${due.days<0?"was due":"is due"} ${when}`,description:"Check the provider’s statement and update the balance once the payment or unlock is confirmed.",icon:"calendar",action:"Review record",label:"Upcoming or recent maturity"};}
  if(monthly.income>0&&monthly.expense>0&&monthly.net<0)return {kind:"activity" as const,title:`You recorded ${fmt(-monthly.net)} more spending than income last month`,description:`Recorded income was ${fmt(monthly.income)} and expenses were ${fmt(monthly.expense)}. Check whether your records are complete and which expenses drove the gap.`,icon:"activity",action:"Review activity",label:"Cash flow"};
  const current=financialProgress(data,{from:today.slice(0,7)+"-01",to:today}),prior=financialProgress(data,{from:lastMonth+"-01",to:lastMonth+"-31"});
  const budget=data.budgets?.find(b=>b.month===today.slice(0,7));
  if(budget?.spendingLimit!=null&&current.expense>budget.spendingLimit)return {kind:"budget" as const,title:"You are over your monthly spending budget",description:`${fmt(current.expense-budget.spendingLimit)} above your chosen limit. Review your recorded expenses.`,icon:"activity",action:"Review budget",label:"Budget check"};
  const daily=[];
  if(current.income>0)daily.push({kind:"activity" as const,title:`${current.spendingRate}% of recorded income spent this month`,description:`${fmt(current.income-current.expense)} remains after recorded expenses. This is not necessarily available cash.`,icon:"activity",action:"Review activity",label:"Spending check"});
  if(current.savingRate!==null)daily.push({kind:"activity" as const,title:`${current.savingRate}% net saved this month`,description:`${fmt(current.savings)} in net recorded savings transfers. Opening balances are excluded.`,icon:"wallet",action:"Review progress",label:"Saving progress"});
  if(current.investmentRate!==null)daily.push({kind:"activity" as const,title:`${current.investmentRate}% net invested this month`,description:`${fmt(current.investments)} in recorded net purchases, excluding reinvested dividends.`,icon:"chart",action:"Review progress",label:"Investing progress"});
  if(prior.spendingRate!==null&&current.spendingRate!==null)daily.push({kind:"activity" as const,title:"Compare your spending habits",description:`Spent ${prior.spendingRate}% of recorded income last month versus ${current.spendingRate}% so far this month. The current month is incomplete.`,icon:"activity",action:"Review activity",label:"Monthly comparison"});
  if(budget?.spendingLimit!=null)daily.push({kind:"budget" as const,title:`${fmt(budget.spendingLimit-current.expense)} left in your spending budget`,description:"Based on recorded expenses and your chosen spending limit.",icon:"wallet",action:"Review budget",label:"Budget check"});
  const latest=data.transactions.map(t=>t.date).sort().at(-1);
  if(!latest||Date.parse(today)-Date.parse(latest)>=7*86400000)daily.push({kind:"activity" as const,title:"Time for a money check-in",description:"Record recent income, expenses or transfers so your progress stays meaningful.",icon:"calendar",action:"Review activity",label:"Check-in"});
  const annual=allGoals(data).find(g=>g.key==="yearly"&&g.target>0&&g.current!==null);
  if(annual&&annual.current!==null)daily.push({kind:"goals" as const,title:annual.current>=annual.target?"You've reached your net worth goal":`${pct(annual.current/annual.target)}% towards your net worth goal`,description:annual.current>=annual.target?"Review your next goal.":`${money(annual.target-annual.current,annual.currency)} left to reach your target.`,icon:"target",action:"See goals",label:"Goal progress"});
  if(t.byCategory["Emergency fund"]>0&&monthly.expense>0){const months=t.byCategory["Emergency fund"]/monthly.expense;daily.push({kind:"goals" as const,title:`Your recorded emergency fund covers ${months.toFixed(1)} months`,description:"Based on last month's recorded expenses.",icon:"shield",action:"See goals",label:"Financial resilience"});}
  if(daily.length)return daily[Math.floor(Date.parse(today)/86400000)%daily.length];
  const goal=allGoals(data).filter(g=>g.target>0&&g.current!==null&&g.current<g.target&&g.current>=0).sort((a,b)=>b.current!/b.target-a.current!/a.target)[0];
  if(goal&&goal.current!==null)return {kind:"goals" as const,title:`${pct(goal.current/goal.target)}% towards your ${goal.title.toLowerCase()} goal`,description:`${money(goal.target-goal.current,goal.currency)} remains to reach your chosen target.`,icon:"target",action:"Review your goals",label:"Goal progress"};
  const liquid=data.holdings.filter(h=>h.category==="Cash"||h.category==="Savings"&&h.product?.type!=="locked-savings").reduce((n,h)=>n+convertToNaira(h.amountMinor,h.currency,s),0);
  if(t.assets>0&&liquid<t.assets/5)return {kind:"money" as const,title:`${pct(liquid/t.assets)}% of your recorded assets are in cash or flexible savings`,description:`${fmt(liquid)} is recorded in these categories. Investments, property, locked savings and earmarked emergency funds are excluded; actual access may differ.`,icon:"wallet",action:"Review balances",label:"Access to your money"};
  if(t.assets>0&&t.debt>0)return {kind:"debt" as const,title:`Debt equals ${pct(t.debt/t.assets)}% of your recorded assets`,description:`You have ${fmt(t.debt)} in recorded debt. Your asset values don't necessarily reflect cash available to repay it.`,icon:"debt",action:"Review debts",label:"Your obligations"};
  const largest=[...t.allocation].sort((a,b)=>b.value-a.value)[0];
  if(t.assets>0&&largest&&largest.value>0)return {kind:largest.category==="Investments"?"invest" as const:"money" as const,title:`${Math.round(largest.share)}% of your recorded assets are in ${largest.category.toLowerCase()}`,description:`${fmt(largest.value)} of your recorded assets are in this category. See how the rest of your wealth is distributed.`,icon:"chart",action:"Review allocation",label:"Asset allocation"};
  if(monthly.income>0&&monthly.expense>0)return {kind:"activity" as const,title:`${fmt(monthly.net)} recorded net cash flow last month`,description:"Income minus expenses you've recorded. Check your entries for a complete picture.",icon:"activity",action:"Review activity",label:"Cash flow"};
  return {kind:"holding" as const,title:"Complete your financial picture",description:"Add balances or debts to put your recorded activity in context.",icon:"wallet",action:"Add a record",label:"Get started"};
}
export function readScreenHash(hash:string):{page:Page;money:MoneyView;invest:InvestView}{
  if(hash==="#money-budget")return {page:"money",money:"budget",invest:"portfolio"};
  if(hash==="#money-activity"||hash==="#activity")return {page:"money",money:"activity",invest:"portfolio"};
  if(hash==="#money"||hash==="#money-balances"||hash==="#holdings")return {page:"money",money:"balances",invest:"portfolio"};
  if(hash==="#invest-dividends")return {page:"invest",money:"balances",invest:"dividends"};
  if(hash==="#invest-diversification")return {page:"invest",money:"balances",invest:"diversification"};
  if(hash==="#invest"||hash==="#invest-portfolio"||hash==="#investments")return {page:"invest",money:"balances",invest:"portfolio"};
  if(hash==="#goals")return {page:"goals",money:"balances",invest:"portfolio"};
  return {page:"home",money:"balances",invest:"portfolio"};
}
export const holdingCategoryLabel=(h:Holding)=>h.product?PRODUCT_LABELS[h.product.type]:h.category==="Debt"?"Amount owed":h.category;
