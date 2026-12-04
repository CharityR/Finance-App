import {MAX_MINOR,MAX_UNITS_MICROS,rateFor,valueForUnits,type DashboardData,type DashboardAction,type Holding,type InvestmentTrade} from "./finance";
import {instrumentFor,instrumentLabel} from "./investments";
import {accountAdjust,spendable,defaultBalance} from "./account-ledger";

export function tradeUpdate(data:DashboardData,a:Extract<DashboardAction,{kind:"investment.trade"}>,now=new Date().toISOString()){
 const i=instrumentFor(a.instrumentId);if(!i||!rateFor(data.settings,i.currency))throw new Error("Choose an investment with an available exchange rate.");
 const matches=data.holdings.filter(h=>h.instrumentId===i.id);
 if(matches.length>1)throw new Error("This investment has multiple old records. Consolidate them before adding transactions.");
 const h=matches[0],history=data.investmentTrades??[],last=history.filter(t=>t.instrumentId===i.id).at(-1);
 if(history.length>=2000)throw new Error("Transaction limit reached.");
 if(last&&a.date<last.date)throw new Error("Enter transactions in date order, from oldest to newest.");
 if(h&&(h.unitsMicros==null||h.averageCostMinor==null))throw new Error("Record the existing units and average cost first.");
 const oldUnits=h?.unitsMicros??0,oldCost=h?(h.costBasisMinor??valueForUnits(oldUnits,h.averageCostMinor!)):0;
 const gross=valueForUnits(a.unitsMicros,a.priceMinor),selling=a.side==="sell";
 if(selling&&a.unitsMicros>oldUnits)throw new Error("You cannot sell more units than you own.");
 if(selling&&a.feesMinor>gross)throw new Error("Fees cannot exceed sale proceeds.");
 const units=oldUnits+(selling?-a.unitsMicros:a.unitsMicros);
 if(units>MAX_UNITS_MICROS||(!h&&data.holdings.length>=200))throw new Error("Portfolio limit reached.");
 const removed=selling?Number((BigInt(oldCost)*BigInt(a.unitsMicros)+BigInt(Math.floor(oldUnits/2)))/BigInt(oldUnits)):0;
 const cost=selling?oldCost-removed:oldCost+gross+a.feesMinor;
 const price=h?.marketPriceMinor??a.currentPriceMinor;
 if(!price)throw new Error("Enter a current market valuation; the trade price is not a current quote.");
 const amount=valueForUnits(units,price),limit=i.currency==="NGN"?MAX_MINOR:100_000_000;
 if(amount>limit||cost>limit||gross>limit||a.feesMinor>limit)throw new Error("Investment exceeds the beta limit.");
 const average=units?Math.max(1,Math.round(cost*1_000_000/units)):0;
 const id=h?.id??crypto.randomUUID();
 const account=a.autoCash&&a.side!=="reinvest"?defaultBalance(data,i.currency,"Cash",now):a.accountId?data.holdings.find(r=>r.id===a.accountId):null;
 const settlement=selling?gross-a.feesMinor:gross+a.feesMinor;
 let delta=0;
 if(a.accountId&&!account)throw new Error("Choose an eligible cash or savings account.");
 if(account){
  if(!account||!spendable(account))throw new Error("Choose an eligible cash or savings account.");
  const settled=account.currency===i.currency?settlement:a.accountAmountMinor;
  if(settled==null||settled<0)throw new Error("Enter the exact amount settled in the funding account's currency.");
  delta=selling?settled:-settled;
  accountAdjust(data,account.id,delta,now);
 }
 const updated:Holding={...(h??{id,name:instrumentLabel(i),category:"Investments",currency:i.currency,instrumentId:i.id,dividendYieldBps:null,note:a.note,quoteSource:"manual",quoteAsOf:now}),unitsMicros:units,averageCostMinor:average,costBasisMinor:cost,marketPriceMinor:price,amountMinor:amount,updatedAt:now};
 const trade:InvestmentTrade={id:crypto.randomUUID(),holdingId:id,instrumentId:i.id,currency:i.currency,rateMinor:rateFor(data.settings,i.currency),side:a.side,date:a.date,unitsMicros:a.unitsMicros,priceMinor:a.priceMinor,feesMinor:a.feesMinor,grossMinor:gross,realizedMinor:selling?gross-a.feesMinor-removed:null,createdAt:now,priorUnits:oldUnits,priorCostMinor:oldCost,createdHolding:!h,accountId:account?.id??null,accountDeltaMinor:delta};
 return {...data,holdings:h?data.holdings.map(r=>r.id===h.id?updated:r):[updated,...data.holdings],investmentTrades:[...history,trade]};
}
export function undoTrade(data:DashboardData,id:string,now=new Date().toISOString()){
 const history=data.investmentTrades??[],t=history.find(r=>r.id===id);
 if(!t||history.filter(r=>r.holdingId===t.holdingId).at(-1)?.id!==id)throw new Error("Only the latest transaction for an investment can be undone.");
 const h=data.holdings.find(r=>r.id===t.holdingId);if(!h||h.marketPriceMinor==null)throw new Error("Holding unavailable.");
 if(h.lastBalanceCorrectionAt&&t.createdAt<=h.lastBalanceCorrectionAt)throw new Error("This transaction predates a balance correction. Edit the current investment instead.");
 if(t.accountId&&t.accountDeltaMinor!=null)accountAdjust(data,t.accountId,-t.accountDeltaMinor,now);
 const holdings=t.createdHolding?data.holdings.filter(r=>r.id!==h.id):data.holdings.map(r=>r.id!==h.id?r:{...r,unitsMicros:t.priorUnits,averageCostMinor:t.priorUnits?Math.max(1,Math.round(t.priorCostMinor*1e6/t.priorUnits)):0,costBasisMinor:t.priorCostMinor,amountMinor:valueForUnits(t.priorUnits,h.marketPriceMinor!),updatedAt:now});
 return {...data,holdings,investmentTrades:history.filter(r=>r.id!==id)};
}
