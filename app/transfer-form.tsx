"use client";
import {useState} from "react";
import {money,parseAmount,todayInLagos,CURRENCIES,type Currency,type DashboardData} from "../lib/finance";
import {spendable} from "../lib/account-ledger";
import {Button,niceDate} from "./ui";
import {inPeriod,type Period} from "../lib/period";
import type {Send} from "./forms";

export function TransferForm({data,send,close,pending,onError}:{data:DashboardData;send:Send;close:()=>void;pending:boolean;onError:(s:string)=>void}){
 const [mode,setMode]=useState<"save"|"withdraw"|"transfer"|"repayment">("save"),[currency,setCurrency]=useState<Currency>("NGN"),[from,setFrom]=useState(""),[to,setTo]=useState(""),[amount,setAmount]=useState(""),[received,setReceived]=useState(""),[date,setDate]=useState(todayInLagos());
 const accounts=data.holdings.filter(spendable),source=accounts.find(h=>h.id===from),destinations=data.holdings.filter(h=>h.id!==from&&(mode==="repayment"?h.category==="Debt":spendable(h))),dest=destinations.find(h=>h.id===to),cross=source&&dest&&source.currency!==dest.currency;
 const group=(v:string)=>{const [w,...f]=v.replaceAll(",","").split(".");return w.replace(/\B(?=(\d{3})+(?!\d))/g,",")+(f.length?"."+f.join("."):"");};
 return <form onSubmit={e=>{e.preventDefault();try{if(mode==="save"||mode==="withdraw"){void send({kind:"money.allocate",currency,amountMinor:parseAmount(amount),date,direction:mode},"Savings updated.");return;}if(!source||!dest)throw new Error("Select both accounts.");const n=parseAmount(amount);void send({kind:"money.transfer",fromId:from,toId:to,fromMinor:n,toMinor:cross?parseAmount(received):n,date,mode},mode==="repayment"?"Debt repayment recorded.":"Transfer recorded.");}catch(e){onError(e instanceof Error?e.message:"Check your entry.");}}}><div className="form-body">
 <label className="field">Type<select value={mode} onChange={e=>{setMode(e.target.value as typeof mode);setTo("");}}><option value="save">Set money aside in savings</option><option value="withdraw">Withdraw savings into cash</option>{accounts.length>=2&&<option value="transfer">Transfer between recorded balances</option>}{accounts.length>0&&data.holdings.some(h=>h.category==="Debt")&&<option value="repayment">Debt principal repayment</option>}</select></label>
 {(mode==="save"||mode==="withdraw")?<label className="field">Currency<select value={currency} onChange={e=>setCurrency(e.target.value as Currency)}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label>:<><label className="field">From<select value={from} onChange={e=>{setFrom(e.target.value);setTo("");}} required><option value="">Choose account</option>{accounts.map(h=><option key={h.id} value={h.id}>{h.name.replace(/^Example /,"")} · {h.currency}</option>)}</select></label>
 <label className="field">{mode==="repayment"?"Debt to repay":"To"}<select value={to} onChange={e=>setTo(e.target.value)} required><option value="">Choose account</option>{destinations.map(h=><option key={h.id} value={h.id}>{h.name.replace(/^Example /,"")} · {h.currency}</option>)}</select></label></>}
 <label className="field">Amount {(mode==="save"||mode==="withdraw")?"("+currency+")":source&&"("+source.currency+")"}<input inputMode="decimal" value={amount} onChange={e=>setAmount(group(e.target.value))} required/></label>
 {mode!=="save"&&mode!=="withdraw"&&cross&&<label className="field">{mode==="repayment"?"Principal repaid":"Amount received"} ({dest.currency})<input inputMode="decimal" value={received} onChange={e=>setReceived(group(e.target.value))} required/></label>}
 <label className="field">Date<input type="date" value={date} max={todayInLagos()} onChange={e=>setDate(e.target.value)} required/></label>
 <p className="form-tip">{mode==="save"||mode==="withdraw"?"Cash and savings update together. Your net worth stays the same.":mode==="repayment"?"Principal reduces both cash and debt; record interest or fees separately as an expense.":"Both recorded balances will be updated. Transfers are not income or expenses; exchange-rate differences can affect the converted total."} Only enter movements not already reflected in balances.</p>
 </div><div className="dialog-actions"><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" disabled={pending}>Save</Button></div></form>;
}
export function TransferHistory({data,hidden,bounds,onUndo}:{data:DashboardData;hidden:boolean;bounds:{from:string;to:string};onUndo:(id:string)=>void}){
 const rows=(data.moneyMovements??[]).filter(t=>inPeriod(t.date,bounds)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
 if(!rows.length)return null;
 return <section className="panel trade-history"><h2>Transfers &amp; repayments</h2>{rows.map(t=><div className="trade-row" key={t.id}><div><strong>{t.fromName.replace(/^Example /,"")} → {t.toName.replace(/^Example /,"")}</strong><small>{niceDate(t.date)} · {t.kind==="repayment"?"Debt principal":"Transfer"}</small></div><div><strong>{hidden?"••••••":money(t.fromMinor,t.fromCurrency,true)}</strong>{t.fromCurrency!==t.toCurrency&&<small>{hidden?"••••••":money(t.toMinor,t.toCurrency,true)}</small>}<button type="button" className="link-button" onClick={()=>{if(window.confirm("Undo this movement and reverse both balance changes?"))onUndo(t.id);}}>Undo</button></div></div>)}</section>;
}
