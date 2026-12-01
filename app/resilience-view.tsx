"use client";
import {useState} from "react";
import {displayValue,money,type DashboardData} from "../lib/finance";
import {financialResilience} from "../lib/resilience";
import {Icon} from "./ui";

export default function ResilienceView({data,hidden,onBalances,onDebt,onActivity,onEmergency}:{data:DashboardData;hidden:boolean;onBalances:()=>void;onDebt:()=>void;onActivity:()=>void;onEmergency:()=>void}){
 const [info,setInfo]=useState(false),r=financialResilience(data),s=data.settings;
 if(!data.holdings.length)return null;
 const fmt=(n:number)=>hidden?"••••••":r.missingRate?"—":money(displayValue(n,s),s.displayCurrency);
 const monthLabel=new Intl.DateTimeFormat("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(r.month+"-01T00:00:00Z"));
 return <section className="panel resilience-card" aria-label="Financial resilience">
  <div className="mini-heading"><div><span className="eyebrow">Financial resilience</span><h2>How prepared are you? <button type="button" className="plain-icon" aria-label="About financial resilience" aria-expanded={info} aria-controls="resilience-info" onClick={()=>setInfo(!info)}><Icon name="info"/></button></h2></div></div>
  {info&&<div className="form-tip" id="resilience-info">Accessible money includes recorded cash and flexible savings only. It excludes emergency savings, locked deposits and investments. Emergency coverage uses recorded spending in the previous completed month, which may be incomplete. Debt-to-assets compares recorded balances, not repayment affordability. No financial health score is assumed.</div>}
  {r.missingRate&&<p className="fine-print">Some balances are missing exchange rates.</p>}
  <div className="resilience-grid">
   <button type="button" className="resilience-metric" onClick={onBalances}><span><Icon name="cash"/> Accessible money</span><strong>{fmt(r.available)}</strong><small>Cash + flexible savings</small></button>
   <button type="button" className="resilience-metric" onClick={onEmergency}><span><Icon name="shield"/> Emergency coverage</span><strong>{hidden?"••••••":r.coverage===null?"—":r.coverage.toFixed(1)+" months"}</strong><small>{r.coverage===null?"Needs fund and expense records":`Based on ${monthLabel} expenses`}</small></button>
   <button type="button" className="resilience-metric" onClick={onDebt}><span><Icon name="debt"/> Debt-to-assets</span><strong>{hidden?"••••••":r.debtShare===null?"—":r.debtShare.toFixed(1)+"%"}</strong><small>{r.debtShare===null?"No ratio available":"Recorded debt ÷ assets"}</small></button>
  </div>
  <details><summary>See what makes up these numbers</summary><div className="resilience-details"><div><span>Cash</span><strong>{fmt(r.cash)}</strong></div><div><span>Flexible savings</span><strong>{fmt(r.flexible)}</strong></div><div><span>Emergency fund</span><strong>{fmt(r.emergency)}</strong></div><div><span>Recorded debt</span><strong>{fmt(r.debt)}</strong></div><div><span>Expenses · {monthLabel}</span><strong>{hidden?"••••••":r.expenses>0?money(displayValue(r.expenses,s),s.displayCurrency):"Not recorded"}</strong></div><button className="link-button" onClick={onActivity}>Review activity</button></div></details>
 </section>;
}
