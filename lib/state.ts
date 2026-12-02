import {DEFAULT_SETTINGS,MAX_MINOR,rateFor,valueForUnits,type DashboardData,type Holding,type Transaction} from "./finance";
import {instrumentFor,instrumentLabel,isCustomId} from "./investments";
import type {MarketQuote} from "./quotes";
import {PRODUCT_CATEGORY} from "./products";
import {validatedFixtureAction} from "./fixtures";
import {tradeUpdate,undoTrade} from "./trades";
import {accountAdjust,moneyTransfer,undoMovement,spendable,defaultBalance} from "./account-ledger";
export class StoreError extends Error{constructor(message:string,readonly status=400){super(message)}}
export const emptyDashboard=():DashboardData=>({settings:{...DEFAULT_SETTINGS},holdings:[],transactions:[],wealthHistory:[]});
function value(units:number,price:number,currency:string){const n=valueForUnits(units,price);if(n>(currency==="NGN"?MAX_MINOR:100_000_000))throw new StoreError("Investment exceeds the beta limit.");return n;}
export function applyAction(previous:DashboardData,raw:unknown,quotes:Record<string,MarketQuote>={}):DashboardData{
 const a=validatedFixtureAction(raw);if(!a)throw new StoreError("Check your test entry.");
 const d=structuredClone(previous),now=new Date().toISOString();
 if((a.kind==="holding.delete"||a.kind==="holding.save"||a.kind==="product.save")&&a.id&&d.investmentTrades?.some(t=>t.holdingId===a.id))throw new StoreError("This holding has transaction history. Preserve the record and use investment transactions instead.");
 const checkRate=(c:Holding["currency"])=>{if(!rateFor(d.settings,c))throw new StoreError("Set the exchange rate in Account settings first.");};
 const saveHolding=(id:string|undefined,values:Omit<Holding,"id">)=>{
  const index=id?d.holdings.findIndex(h=>h.id===id):-1;
  if(id&&index<0)throw new StoreError("Holding not found.",404);
  if(!id&&d.holdings.length>=200)throw new StoreError("Holding limit reached.");
  const h={id:id??crypto.randomUUID(),...values};if(index<0)d.holdings.unshift(h);else d.holdings[index]=h;
 };
 if((a.kind==="holding.delete"||a.kind==="holding.save"||a.kind==="product.save")&&a.id){const h=d.holdings.find(h=>h.id===a.id),linked=d.transactions.some(t=>t.accountId===a.id)||d.investmentTrades?.some(t=>t.accountId===a.id)||d.moneyMovements?.some(t=>t.fromId===a.id||t.toId===a.id);if(linked&&!(a.kind==="holding.delete"&&a.detachLinked&&h&&h.category!=="Investments")&&(a.kind!=="holding.save"||!h||a.currency!==h.currency||a.category!==h.category))throw new StoreError("This account has linked activity and cannot be deleted or reclassified.");}
 const adjust=(id:string,delta:number)=>{try{accountAdjust(d,id,delta,now)}catch(e){throw new StoreError(e instanceof Error?e.message:"Could not update account.");}};
 switch(a.kind){
 case "money.allocate":{checkRate(a.currency);try{const cash=defaultBalance(d,a.currency,"Cash",now),savings=defaultBalance(d,a.currency,"Savings",now);moneyTransfer(d,{kind:"money.transfer",fromId:a.direction==="save"?cash.id:savings.id,toId:a.direction==="save"?savings.id:cash.id,fromMinor:a.amountMinor,toMinor:a.amountMinor,date:a.date,mode:"transfer"},now);}catch(e){throw new StoreError(e instanceof Error?e.message:"Could not move savings.");}break;}
 case "cash.reconcile":{checkRate(a.currency);if(d.holdings.some(h=>h.currency===a.currency))throw new StoreError("Link previous activity individually when balances already exist.");const rows=d.transactions.filter(t=>t.currency===a.currency&&!t.accountId&&!t.balanceDetached);const net=rows.reduce((n,t)=>n+(t.type==="income"?t.amountMinor:-t.amountMinor),0);if(!rows.length||net<0)throw new StoreError("No positive cash balance can be calculated from this activity.");const cash=defaultBalance(d,a.currency,"Cash",now);adjust(cash.id,net);d.transactions=d.transactions.map(t=>rows.some(r=>r.id===t.id)?{...t,accountId:cash.id}:t);break;}
 case "money.transfer":try{moneyTransfer(d,a,now);}catch(e){throw new StoreError(e instanceof Error?e.message:"Could not transfer.");}break;
 case "money.transfer.undo":try{undoMovement(d,a.id,now);}catch(e){throw new StoreError(e instanceof Error?e.message:"Could not undo transfer.");}break;
 case "investment.trade":try{return tradeUpdate(d,a,now);}catch(e){throw new StoreError(e instanceof Error?e.message:"Could not record transaction.");}
 case "investment.trade.undo":try{return undoTrade(d,a.id,now);}catch(e){throw new StoreError(e instanceof Error?e.message:"Could not undo transaction.");}
 case "beta.reset":return emptyDashboard();
 case "wealth.checkin":case "wealth.snapshot":if(!d.holdings.length)throw new StoreError("Add a balance before recording your net worth.");for(const h of d.holdings)checkRate(h.currency);break;
 case "holding.save":checkRate(a.currency);saveHolding(a.id,{name:a.name,category:a.category,currency:a.currency,amountMinor:a.amountMinor,note:a.note,instrumentId:a.instrumentId??null,dividendYieldBps:a.dividendYieldBps??null,updatedAt:now});break;
 case "product.save":checkRate(a.currency);saveHolding(a.id,{name:a.name,category:PRODUCT_CATEGORY(a.product.type),currency:a.currency,amountMinor:a.amountMinor,note:a.note,instrumentId:null,dividendYieldBps:null,product:a.product,updatedAt:now});break;
 case "investment.autoSave":case "investment.save":{
  const i=instrumentFor(a.instrumentId);if(!i)throw new StoreError("Choose a supported investment.");checkRate(i.currency);
  if(d.holdings.some(h=>h.instrumentId===i.id&&h.id!==a.id))throw new StoreError("This investment is already in your portfolio. Update it instead.",409);
  const tracked=d.holdings.find(h=>h.id===a.id);
  const hasHistory=!!tracked&&!!d.investmentTrades?.some(t=>t.holdingId===tracked.id);
  if(hasHistory&&tracked?.instrumentId!==a.instrumentId)throw new StoreError("This security has recorded trades. Add a separate investment for a different security.");
  const correction=!!tracked&&(a.unitsMicros!==tracked.unitsMicros||a.averageCostMinor!==tracked.averageCostMinor||a.instrumentId!==tracked.instrumentId);
  const q=a.kind==="investment.autoSave"&&a.manualPriceMinor?{priceMinor:a.manualPriceMinor,source:"manual" as const,asOf:now,dividend:tracked?.instrumentId===i.id&&tracked.annualDividendPerUnitMinor!=null&&(tracked.dividendSource==="finnhub"||tracked.dividendSource==="kobo")?{annualMinor:tracked.annualDividendPerUnitMinor,frequency:tracked.dividendFrequency??null,source:tracked.dividendSource,asOf:tracked.dividendAsOf??null}:null}:quotes[i.id];
  if(!q||q.source==="sample")throw new StoreError("Market price unavailable. Enter a published price manually.",503);
  const enteredCost=value(a.unitsMicros,a.averageCostMinor,i.currency),costBasis=correction?enteredCost:tracked?.costBasisMinor??enteredCost;
  saveHolding(a.id,{name:instrumentLabel(i),category:"Investments",currency:i.currency,amountMinor:value(a.unitsMicros,q.priceMinor,i.currency),instrumentId:i.id,dividendYieldBps:null,unitsMicros:a.unitsMicros,averageCostMinor:a.averageCostMinor,costBasisMinor:costBasis,lastBalanceCorrectionAt:correction&&hasHistory?now:tracked?.lastBalanceCorrectionAt,marketPriceMinor:q.priceMinor,quoteSource:q.source,quoteAsOf:q.asOf,annualDividendPerUnitMinor:a.kind==="investment.save"?a.annualDividendPerUnitMinor:q.dividend?.annualMinor??null,dividendFrequency:a.kind==="investment.save"?a.dividendFrequency:q.dividend?.frequency??null,dividendSource:q.dividend?.source??null,dividendAsOf:q.dividend?.asOf??null,note:a.note,updatedAt:now});break;
 }
 case "quotes.refresh":d.holdings=d.holdings.map(h=>{if(!h.instrumentId||h.unitsMicros==null||isCustomId(h.instrumentId))return h;const q=quotes[h.instrumentId];if(!q||q.source==="sample")return h;return {...h,amountMinor:value(h.unitsMicros,q.priceMinor,h.currency),marketPriceMinor:q.priceMinor,quoteSource:q.source,quoteAsOf:q.asOf,annualDividendPerUnitMinor:q.dividend?.annualMinor??null,dividendFrequency:q.dividend?.frequency??null,dividendSource:q.dividend?.source??null,dividendAsOf:q.dividend?.asOf??null,updatedAt:now};});break;
 case "holding.delete":if(!d.holdings.some(h=>h.id===a.id))throw new StoreError("Holding not found.",404);d.transactions=d.transactions.map(t=>t.accountId===a.id?{...t,accountId:null,balanceDetached:true}:t);d.holdings=d.holdings.filter(h=>h.id!==a.id);break;
 case "transaction.save":{const index=a.id?d.transactions.findIndex(t=>t.id===a.id):-1;if(a.id&&index<0)throw new StoreError("Activity not found.",404);if(!a.id&&d.transactions.length>=2000)throw new StoreError("Activity limit reached.");const previous=index>=0?d.transactions[index]:null;const deltas=new Map<string,number>();if(previous?.accountId)deltas.set(previous.accountId,previous.type==="income"?-previous.amountMinor:previous.amountMinor);const accountId=a.autoCash?defaultBalance(d,a.currency,"Cash",now).id:a.accountId;if(accountId){const account=d.holdings.find(h=>h.id===accountId);if(!account||!spendable(account)||account.currency!==a.currency)throw new StoreError("Select a cash or savings account in the transaction currency.");deltas.set(accountId,(deltas.get(accountId)??0)+(a.type==="income"?a.amountMinor:-a.amountMinor));}for(const [id,delta] of deltas)adjust(id,delta);const t:Transaction={id:a.id??crypto.randomUUID(),accountId:accountId??null,balanceDetached:!accountId&&previous?.balanceDetached===true,name:a.name,type:a.type,category:a.category,currency:a.currency,amountMinor:a.amountMinor,date:a.date,rateMinor:a.rateMinor,note:a.note,updatedAt:now};if(index<0)d.transactions.unshift(t);else d.transactions[index]=t;d.transactions.sort((x,y)=>y.date.localeCompare(x.date)||y.updatedAt.localeCompare(x.updatedAt));break;}
 case "transaction.delete":{const t=d.transactions.find(t=>t.id===a.id);if(!t)throw new StoreError("Activity not found.",404);if(t.accountId)adjust(t.accountId,t.type==="income"?-t.amountMinor:t.amountMinor);d.transactions=d.transactions.filter(t=>t.id!==a.id);break;}
 case "profile.save":d.settings={...d.settings,preferredName:a.preferredName};break;
 case "goals.save":d.settings={...d.settings,savingsGoal:a.savingsGoal,emergencyGoal:a.emergencyGoal,yearlyGoal:a.yearlyGoal,localInvestmentGoal:a.localInvestmentGoal??d.settings.localInvestmentGoal,internationalInvestmentGoal:a.internationalInvestmentGoal??d.settings.internationalInvestmentGoal,localDividendGoal:a.localDividendGoal??d.settings.localDividendGoal,internationalDividendGoal:a.internationalDividendGoal??d.settings.internationalDividendGoal,goalDates:a.goalDates??d.settings.goalDates};break;
 case "investmentGoals.save":d.settings={...d.settings,localInvestmentGoal:a.localInvestmentGoal,internationalInvestmentGoal:a.internationalInvestmentGoal,localDividendGoal:a.localDividendGoal,internationalDividendGoal:a.internationalDividendGoal};break;
 case "settings.save":{const next={...d.settings,displayCurrency:a.displayCurrency,usdRate:a.usdRate,gbpRate:a.gbpRate,eurRate:a.eurRate,ratesUpdatedAt:a.usdRate===d.settings.usdRate&&a.gbpRate===d.settings.gbpRate&&a.eurRate===d.settings.eurRate?d.settings.ratesUpdatedAt:now,rateSource:a.usdRate===d.settings.usdRate&&a.gbpRate===d.settings.gbpRate&&a.eurRate===d.settings.eurRate?d.settings.rateSource:"manual" as const};for(const h of d.holdings)if(!rateFor(next,h.currency))throw new StoreError("Keep an exchange rate for each currency you hold.");d.settings=next;break;}
 }
 return d;
}
