"use client";
import {useState} from "react";
import {money,todayInLagos,type DashboardData} from "../lib/finance";
import {historySeries} from "../lib/wealth-history";
import {historyChange,historyScale} from "../lib/history-chart";
import {periodBounds,inPeriod,type Period} from "../lib/period";
import {Icon} from "./ui";
const dateLabel=(date:string)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
const shortDate=(date:string)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
export default function WealthHistory({data,hidden,pending,onCapture}:{data:DashboardData;hidden:boolean;pending:boolean;onCapture:()=>void}){
 const [period,setPeriod]=useState<Period>("all"),[from,setFrom]=useState(""),[to,setTo]=useState(""),[info,setInfo]=useState(false),currency=data.settings.displayCurrency;
 const points=historySeries(data,currency).filter(p=>inPeriod(p.date,periodBounds(period,from,to))),history=data.wealthHistory??[],first=points[0],last=points.at(-1),change=historyChange(points);
 const {bottom,top}=historyScale(points),start=first?Date.parse(first.date):0,end=last?Date.parse(last.date):start;
 const fmt=(v:number)=>money(v,currency,true),signed=(n:number)=>(n>0?"+":"")+fmt(n);
 const axis=(n:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency,notation:"compact",maximumFractionDigits:2}).format(n/100);
 const y=(v:number)=>12+120*(top-v)/(top-bottom);
 const coords=points.map(p=>({x:end===start?324:12+612*(Date.parse(p.date)-start)/(end-start),y:y(p.value)}));
 if(!data.holdings.length&&!history.length)return null;
 return <section className="panel wealth-history wealth-history-clean" aria-label="Net worth history">
  <div className="wealth-toolbar"><h2>Net worth over time <button type="button" className="plain-icon" aria-label="About net worth history" aria-expanded={info} onClick={()=>setInfo(!info)}><Icon name="info"/></button></h2>{!hidden&&history.length>0&&<select className="quiet-period" aria-label="Net worth period" value={period} onChange={e=>setPeriod(e.target.value as Period)}><option value="month">This month</option><option value="last-month">Last month</option><option value="quarter">This quarter</option><option value="year">This year</option><option value="all">All time</option><option value="custom">Custom</option></select>}</div>
  {info&&<div className="form-tip">These are recorded net worth snapshots, not investment returns. Income, spending, asset prices, exchange rates and corrections can change them. <button type="button" className="link-button" disabled={pending||!data.holdings.length} onClick={onCapture}>Refresh today’s snapshot</button></div>}
  {hidden?<p className="fine-print">History hidden</p>:<>{period==="custom"&&<div className="field-row"><label className="field">From<input type="date" value={from} max={to||todayInLagos()} onChange={e=>setFrom(e.target.value)}/></label><label className="field">To<input type="date" value={to} min={from||undefined} max={todayInLagos()} onChange={e=>setTo(e.target.value)}/></label></div>}
  {!first?<p className="wealth-empty">No recorded values for this period.</p>:!change?<div className="wealth-baseline"><strong>{fmt(first.value)}</strong><small>First recorded value · {dateLabel(first.date)}</small></div>:<>
   <div className="wealth-change"><div><strong className={change.amount<0?"negative":change.amount>0?"positive":""}>{signed(change.amount)}</strong>{change.percent!==null&&<span className={`wealth-percent ${change.amount<0?"negative":"positive"}`}>{change.percent>0?"+":""}{change.percent.toFixed(2)}%</span>}</div><span>{shortDate(first.date)} – {shortDate(last!.date)} · Net worth change</span></div>
   {points.length>=3&&<div className="wealth-chart-layout"><div className="wealth-y-labels"><span>{axis(top)}</span><span>{axis((top+bottom)/2)}</span><span>{axis(bottom)}</span></div><div className="wealth-plot"><svg viewBox="0 0 636 144" preserveAspectRatio="none" className="wealth-chart" role="img" aria-label={`Recorded net worth over ${points.length} days, from ${fmt(first.value)} to ${fmt(last!.value)}`}><path d="M12 12H624M12 72H624M12 132H624" stroke="currentColor" opacity=".14" fill="none"/><polyline points={coords.map(p=>`${p.x},${p.y}`).join(" ")} stroke="var(--green)" strokeWidth="2.5" strokeLinejoin="round" fill="none"/>{coords.map((p,i)=><circle key={points[i].date} cx={p.x} cy={p.y} r={points.length>120?1.3:2.4} fill="var(--green)"><title>{dateLabel(points[i].date)}: {fmt(points[i].value)}</title></circle>)}</svg><div className="wealth-x-labels"><span>{shortDate(first.date)}</span><span>{shortDate(last!.date)}</span></div></div></div>}
   <details className="wealth-values"><summary>View history <span>{points.length} records</span></summary><div className="wealth-history-list">{[...points].reverse().map(p=><div key={p.date}><span>{dateLabel(p.date)}</span><strong>{fmt(p.value)}</strong></div>)}</div></details>
  </>}</>}
 </section>;
}
