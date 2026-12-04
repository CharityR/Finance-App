import {MAX_MINOR,rateFor,type DashboardData,type DashboardAction,type Holding,type Currency} from "./finance";

export function spendable(h:Holding){return ["Cash","Savings","Emergency fund"].includes(h.category)&&!h.product;}
export function accountAdjust(data:DashboardData,id:string,delta:number,now:string,allowDebt=false){
 const h=data.holdings.find(r=>r.id===id);
 if(!h||!(spendable(h)||(allowDebt&&h.category==="Debt")))throw new Error("Choose an eligible recorded account.");
 const amount=h.amountMinor+delta,limit=h.currency==="NGN"?MAX_MINOR:100_000_000;
 if(!Number.isSafeInteger(amount)||amount<0||amount>limit)throw new Error(amount<0?"The recorded balance is insufficient. Check the account balance or record without linking.":"Account balance exceeds the beta limit.");
 data.holdings=data.holdings.map(r=>r.id===id?{...r,amountMinor:amount,updatedAt:now}:r);
}
export function moneyTransfer(data:DashboardData,a:Extract<DashboardAction,{kind:"money.transfer"}>,now:string){
 const from=data.holdings.find(h=>h.id===a.fromId),to=data.holdings.find(h=>h.id===a.toId);
 if(!from||!to||from.id===to.id||!spendable(from)||!(a.mode==="repayment"?to.category==="Debt":spendable(to)))throw new Error("Choose two different eligible accounts.");
 if(from.currency===to.currency&&a.fromMinor!==a.toMinor)throw new Error("Same-currency transfers must use the same amount.");
 if((data.moneyMovements??[]).length>=2000)throw new Error("Transfer limit reached.");
 accountAdjust(data,from.id,-a.fromMinor,now);
 accountAdjust(data,to.id,a.mode==="repayment"?-a.toMinor:a.toMinor,now,a.mode==="repayment");
 data.moneyMovements=[...(data.moneyMovements??[]),{id:crypto.randomUUID(),fromId:from.id,toId:to.id,fromName:from.name,toName:to.name,fromCurrency:from.currency,toCurrency:to.currency,fromCategory:from.category,toCategory:to.category,fromRateMinor:rateFor(data.settings,from.currency),toRateMinor:rateFor(data.settings,to.currency),fromMinor:a.fromMinor,toMinor:a.toMinor,date:a.date,kind:a.mode,createdAt:now}];
}
export function undoMovement(data:DashboardData,id:string,now:string){
 const row=data.moneyMovements?.find(r=>r.id===id);if(!row)throw new Error("Transfer not found.");
 accountAdjust(data,row.toId,row.kind==="repayment"?row.toMinor:-row.toMinor,now,row.kind==="repayment");
 accountAdjust(data,row.fromId,row.fromMinor,now);
 data.moneyMovements=data.moneyMovements!.filter(r=>r.id!==id);
}

export function defaultBalance(data:DashboardData,currency:Currency,category:"Cash"|"Savings",now:string){
 const name=category==="Cash"?"Available cash":"Savings";
 const rows=data.holdings.filter(h=>h.category===category&&h.currency===currency&&!h.product);
 const existing=rows.find(h=>h.name===name)??(rows.length===1?rows[0]:undefined);
 if(existing)return existing;
 if(data.holdings.length>=200)throw new Error("Balance limit reached.");
 const h:Holding={id:crypto.randomUUID(),name,category,currency,amountMinor:0,instrumentId:null,dividendYieldBps:null,note:"Fictional test record",updatedAt:now};
 data.holdings.unshift(h);return h;
}
