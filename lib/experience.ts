import {convertToNaira,monthSummary,progress,summarize,todayInLagos,transactionNaira,type Category,type DashboardData,type Holding,type Transaction} from "./finance";
import {investmentGoalValue,investmentSummary} from "./investments";
export type Page="home"|"money"|"invest"|"goals";
export type MoneyView="balances"|"activity";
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
export function dividendReceipts(data:DashboardData,year=todayInLagos().slice(0,4)){
  const rows=data.transactions.filter(t=>t.date.startsWith(`${year}-`)&&isDividendReceipt(t)).sort((a,b)=>b.date.localeCompare(a.date));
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
    {key:"yearly",title:`${year} net-worth goal`,description:"Grow your overall wealth",icon:"target",color:"yearly",group:"money",market:null,currency:"NGN" as const,current:t.netWorth,target:s.yearlyGoal},
    {key:"localInvest",title:"Local portfolio",description:"Nigerian investment value",icon:"chart",color:"savings",group:"invest",market:"Nigeria",currency:"NGN" as const,current:i.local.value,target:s.localInvestmentGoal},
    {key:"localDividend",title:"Local dividend income",description:"Estimated annual dividends",icon:"income",color:"emergency",group:"invest",market:"Nigeria",currency:"NGN" as const,current:i.local.forecastCount?i.local.dividends:null,target:s.localDividendGoal},
    {key:"intlInvest",title:"International portfolio",description:"Overseas investment value",icon:"chart",color:"savings",group:"invest",market:"International",currency:"USD" as const,current:investmentGoalValue(i.international.value,"international",s),target:s.internationalInvestmentGoal},
    {key:"intlDividend",title:"International dividend income",description:"Estimated annual dividends",icon:"income",color:"emergency",group:"invest",market:"International",currency:"USD" as const,current:i.international.forecastCount?investmentGoalValue(i.international.dividends,"international",s):null,target:s.internationalDividendGoal},
  ];
}
export type MoneyGoal=ReturnType<typeof allGoals>[number];
export function goalCounts(data:DashboardData){const active=allGoals(data).filter(g=>g.target>0);return {active:active.length,complete:active.filter(g=>g.current!==null&&progress(g.current,g.target).reached).length};}
export function usefulInsight(data:DashboardData){
  const t=summarize(data),i=investmentSummary(data),lastMonth=previousMonth(),expenses=monthSummary(data,lastMonth).expense;
  if(!data.holdings.length)return {kind:"holding" as const,title:"Start with what you have",description:"Add a savings account, investment, cash balance or debt to see your financial picture.",icon:"wallet",action:"Add your first balance"};
  if(t.byCategory["Emergency fund"]>0&&expenses>0){const months=t.byCategory["Emergency fund"]/expenses;return {kind:"goals" as const,title:`Your emergency fund covers ${months.toFixed(1)} months`,description:`That is based on the expenses you recorded last month. Keep your activity up to date for a more useful estimate.`,icon:"shield",action:"See your goals"};}
  if(i.local.unclassified+i.international.unclassified>0)return {kind:"invest" as const,title:"Get to know your investments",description:"Some investments are still generic. Choose the specific stocks or ETFs to understand your allocation and dividend estimates.",icon:"chart",action:"Explore investments"};
  if(!data.transactions.length)return {kind:"transaction" as const,title:"See where your money goes",description:"Record income and expenses to understand your cash flow and how it supports your goals.",icon:"activity",action:"Record an activity"};
  if(i.positionCount>0)return {kind:"invest" as const,title:`${i.internationalShare}% of your investments are listed abroad`,description:"Explore your local and international investment mix. Listed markets are not the same as underlying fund exposure.",icon:"chart",action:"See your investment mix"};
  return {kind:"goals" as const,title:"Give your money a purpose",description:"A goal can help you understand how your current balances fit into the bigger picture.",icon:"target",action:"Review goals"};
}
export function readScreenHash(hash:string):{page:Page;money:MoneyView;invest:InvestView}{
  if(hash==="#money-activity"||hash==="#activity")return {page:"money",money:"activity",invest:"portfolio"};
  if(hash==="#money"||hash==="#money-balances"||hash==="#holdings")return {page:"money",money:"balances",invest:"portfolio"};
  if(hash==="#invest-dividends")return {page:"invest",money:"balances",invest:"dividends"};
  if(hash==="#invest-diversification")return {page:"invest",money:"balances",invest:"diversification"};
  if(hash==="#invest"||hash==="#invest-portfolio"||hash==="#investments")return {page:"invest",money:"balances",invest:"portfolio"};
  if(hash==="#goals")return {page:"goals",money:"balances",invest:"portfolio"};
  return {page:"home",money:"balances",invest:"portfolio"};
}
export const holdingCategoryLabel=(h:Holding)=>h.product?({"mutual-fund":"Mutual fund","money-market":"Money market fund",bond:"Bond","treasury-bill":"Treasury bill","locked-savings":"Locked savings"})[h.product.type]:h.category==="Debt"?"Amount owed":h.category;
