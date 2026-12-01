"use client";
import {useState} from "react";
import {displayValue,money,type DashboardData} from "../lib/finance";
import {investmentIntelligence} from "../lib/investment-intelligence";
import {Icon} from "./ui";

export default function InvestmentIntelligence({data,hidden,onAllocation,onIncome}:{data:DashboardData;hidden:boolean;onAllocation:()=>void;onIncome:()=>void}){
 const [info,setInfo]=useState(false),a=investmentIntelligence(data),s=data.settings;
 if(!a.positionCount)return null;
 const fmt=(n:number)=>hidden?"••••••":money(displayValue(n,s),s.displayCurrency,true);
 const percent=(n:number)=>hidden?"••••••":n.toFixed(1)+"%";
 const signed=(n:number)=>hidden?"••••••":(n>0?"+":"")+fmt(n);
 return <div className="investment-intelligence">
   <div className="mini-heading"><h3>Portfolio at a glance <button type="button" className="plain-icon" aria-label="About portfolio analysis" aria-expanded={info} aria-controls="portfolio-analysis-info" onClick={()=>setInfo(!info)}><Icon name="info"/></button></h3></div>
   {info&&<div className="form-tip" id="portfolio-analysis-info">Change in value compares recorded value with recorded cost, using current exchange rates on both. It excludes fees, distributions, realized gains and currency returns. Annual income includes available gross historical dividend estimates, bond coupons and indicative money-market yields; Treasury bill maturity proceeds are excluded. Missing estimates are not zero. Concentration is by recorded position, not underlying ETF exposure.</div>}
   {a.missingRate?<p className="fine-print">Add missing exchange rates to calculate portfolio analysis.</p>:<div className="resilience-grid">
     {a.costCount>0&&<div className="resilience-metric"><span><Icon name="chart"/> Change vs recorded cost</span><strong className={a.gain<0?"negative":"positive"}>{signed(a.gain)}</strong><small>{hidden?"Recorded cost coverage hidden":a.coverage===null?"Recorded cost only":percent(a.coverage)+" of portfolio value covered"}</small></div>}
     {a.largest&&<button type="button" className="resilience-metric" onClick={onAllocation}><span><Icon name="chart"/> Largest position</span><strong>{hidden?"••••••":percent(a.largest.share)}</strong><small>{hidden?"Position hidden":a.largest.label}</small></button>}
     <div className="resilience-metric"><span><Icon name="income"/> Estimated annual income</span><strong>{a.incomeCount?fmt(a.income):"—"}</strong><small>{a.incomeCount?a.incomeCount+" of "+a.positionCount+" records estimated · gross":"Income data unavailable"}</small></div>
   </div>}
   {!a.missingRate&&a.ranked.length>0&&<details><summary>Value changes by investment</summary><div className="resilience-details"><div><span>Recorded cost</span><strong>{fmt(a.invested)}</strong></div><div><span>Current tracked value</span><strong>{fmt(a.value)}</strong></div>{a.ranked.map(p=><div key={p.id}><span>{hidden?"Position":p.label}</span><strong className={p.gain<0?"negative":"positive"}>{signed(p.gain)}</strong></div>)}</div></details>}
 </div>;
}
