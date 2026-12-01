"use client";
import {useState} from "react";
import {money,todayInLagos,type DashboardData} from "../lib/finance";
import {historySeries} from "../lib/wealth-history";
import {Button,Icon} from "./ui";

const ranges=[{label:"30 days",days:30},{label:"90 days",days:90},{label:"1 year",days:365},{label:"All",days:null}] as const;
const dateLabel=(date:string)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));

export default function WealthHistory({data,hidden,pending,onCapture}:{data:DashboardData;hidden:boolean;pending:boolean;onCapture:()=>void}){
 const [range,setRange]=useState<number|null>(null),[info,setInfo]=useState(false),currency=data.settings.displayCurrency;
 const points=historySeries(data,currency,range),history=data.wealthHistory??[],first=points[0],last=points.at(-1);
 const today=todayInLagos(),lastSaved=history.at(-1),canCapture=data.holdings.length>0;
 const fmt=(v:number)=>money(v,currency,true);
 const change=first&&last&&points.length>1?last.value-first.value:null;
 const min=points.length?Math.min(...points.map(p=>p.value)):0,max=points.length?Math.max(...points.map(p=>p.value)):0;
 const start=first?Date.parse(first.date):0,end=last?Date.parse(last.date):start;
 const coordinate=(p:{date:string;value:number})=>({x:end===start?300:16+568*(Date.parse(p.date)-start)/(end-start),y:max===min?76:12+128*(max-p.value)/(max-min)});
 const coords=points.map(coordinate);
 if(!canCapture&&!history.length)return null;
 return <section className="panel wealth-history" aria-label="Net worth history">
   <div className="mini-heading"><div><span className="eyebrow">Your progress</span><h2>Net worth over time <button type="button" className="plain-icon" aria-label="About net worth history" aria-expanded={info} aria-controls="wealth-history-info" onClick={()=>setInfo(!info)}><Icon name="info"/></button></h2></div><Button variant="secondary" icon="check" onClick={onCapture} disabled={pending||!canCapture}>{lastSaved?.date===today?"Update today":"Save today"}</Button></div>
   {info&&<div id="wealth-history-info" className="form-tip">Snapshots are saved when you visit on a new day or update records. Changes include deposits, withdrawals, updated valuations, debts and exchange rates; they are not investment returns. {currency==="USD"?"Each point uses its recorded USD reference rate. ":""}{lastSaved?`Last saved ${dateLabel(lastSaved.date)}.`:""} {points.length===1?"Your next recorded day will show the change.":""}</div>}
   {hidden?<p className="fine-print">History is hidden while your balances are private.</p>:<>
     {history.length>0&&<div className="wealth-ranges" role="group" aria-label="History time range">{ranges.map(r=><button key={r.label} type="button" aria-pressed={r.days===range} onClick={()=>setRange(r.days)}>{r.label}</button>)}</div>}
     {!points.length?<p className="wealth-empty">{history.length?"No recorded values in this range or currency.":"Save your first snapshot to start tracking your progress."}</p>:points.length===1?<div className="wealth-baseline"><strong>{fmt(first.value)}</strong><small>Starting point · {dateLabel(first.date)}</small></div>:<>
       <div className="wealth-change"><strong className={change!<0?"negative":"positive"}>{change!>0?"+":""}{fmt(change!)}</strong><span>Change between {dateLabel(first.date)} and {dateLabel(last!.date)}</span></div>
       <svg className="wealth-chart" viewBox="0 0 600 152" role="img" aria-label={`Net worth history: ${fmt(first.value)} on ${dateLabel(first.date)}, ${fmt(last!.value)} on ${dateLabel(last!.date)}; ${points.length} recorded days.`}>
         <path d="M16 12H584M16 76H584M16 140H584" stroke="currentColor" opacity=".12" strokeWidth="1" fill="none"/>
         <polyline points={coords.map(p=>`${p.x},${p.y}`).join(" ")} stroke="var(--green)" strokeWidth="2.5" strokeDasharray="5 4" strokeLinejoin="round" fill="none"/>
         {coords.map((p,i)=><circle key={points[i].date} cx={p.x} cy={p.y} r={points.length>120?1.4:3.2} fill="var(--green)"><title>{dateLabel(points[i].date)}: {fmt(points[i].value)}</title></circle>)}
       </svg>
       <div className="wealth-chart-axis"><span>{dateLabel(first.date)} · {fmt(first.value)}</span><span>{dateLabel(last!.date)} · {fmt(last!.value)}</span></div>
       <details><summary>View recorded values ({points.length})</summary><div className="wealth-history-list">{[...points].reverse().map(p=><div key={p.date}><span>{dateLabel(p.date)}</span><strong>{fmt(p.value)}</strong></div>)}</div></details>
     </>}
   </>}
 </section>;
}
