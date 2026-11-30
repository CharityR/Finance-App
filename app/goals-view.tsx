"use client";
import {useState} from "react";
import {money,progress,type DashboardData} from "../lib/finance";
import {allGoals,goalCounts,type InvestView,type MoneyGoal} from "../lib/experience";
import {Button,Icon} from "./ui";
import {ScreenHeading,ScreenTabs} from "./screen-ui";
import type {Modal} from "./forms";

function GoalCard({goal,hidden,onEdit,onInvest}:{goal:MoneyGoal;hidden:boolean;onEdit:()=>void;onInvest:(view:InvestView)=>void}){
  const p=progress(goal.current??0,goal.target),reached=goal.target>0&&goal.current!==null&&p.reached;
  const fmt=(v:number)=>hidden?"••••••":money(v,goal.currency);
  return <article className={`panel goal new-goal ${goal.color}${reached?" reached":""}`}><div className="new-goal-heading"><span className="goal-icon"><Icon name={reached?"check":goal.icon}/></span><div><h3>{goal.title}</h3><p>{goal.description}</p></div>{reached&&<span className="goal-reached"><Icon name="check"/>Reached</span>}</div><div className="goal-focused-value"><div><strong>{goal.current===null?"—":fmt(goal.current)}</strong><span>{goal.target>0?`of ${fmt(goal.target)}`:"No target set yet"}</span></div><strong className="goal-percentage">{goal.target>0&&goal.current!==null?`${p.percent}%`:"—"}</strong></div><div className="progress-track" role="progressbar" aria-label={`${goal.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(p.percent,100)}><div style={{width:`${p.width}%`}}/></div><div className="new-goal-footer"><span>{reached?"A milestone worth celebrating!":goal.current===null?(goal.key.toLowerCase().includes("dividend")?"Estimate not available yet":"Exchange rate unavailable"):goal.target>0?`${fmt(p.remaining)} left`:"Choose your target"}</span><button className="link-button" onClick={onEdit}>{goal.target>0?"Edit":"Set goal"}</button></div>{goal.current===null&&goal.key.toLowerCase().includes("dividend")&&<button className="link-button goal-yield-link" onClick={()=>onInvest("dividends")}>Review dividend data</button>}</article>;
}
type Props={data:DashboardData;hidden:boolean;open:(modal:Modal)=>void;onInvest:(view:InvestView)=>void};
export default function GoalsScreen({data,hidden,open,onInvest}:Props){
 const [filter,setFilter]=useState<"all"|"money"|"invest">("all"),goals=allGoals(data),counts=goalCounts(data);
 const onEdit=(group:string)=>open({kind:"goals"});
 return <section id="goals" className="screen goals-screen" aria-label="Goals">
  <ScreenHeading kicker="Make progress feel good" title="My goals" description="Give your money a destination. Celebrate the progress, one step at a time." action={<Button icon="target" onClick={()=>onEdit(filter==="invest"?"invest":"money")}>Set goals</Button>}/>
  <div className="panel goals-intro"><div className="goals-intro-symbol"><Icon name={counts.complete>0?"check":"target"}/></div><div><h2>{counts.complete>0?`${counts.complete} ${counts.complete===1?"milestone":"milestones"} reached!`:counts.active?`${counts.active} ${counts.active===1?"goal":"goals"} in progress`:"Your next milestone starts here"}</h2><p>{counts.active?"Every bit of progress is worth noticing.":"Choose a savings, net-worth or dividend target."}</p></div><div className="goals-intro-counts"><span><strong>{counts.active}</strong> active</span><span><strong>{counts.complete}</strong> reached</span></div></div>
  <ScreenTabs items={[{key:"all",label:"All goals"},{key:"money",label:"Everyday & wealth"},{key:"invest",label:"Investing & income"}]} value={filter} onChange={setFilter} label="Goal categories"/>
  {filter!=="invest"&&goals.some(g=>g.group==="money"&&g.target>0)&&<div className="goal-section"><div className="mini-heading"><div><h2>Everyday & overall wealth</h2><p>Build a more comfortable financial life.</p></div><Button variant="text" icon="edit" onClick={()=>onEdit("money")}>Edit goals</Button></div><div className="goal-grid-focused">{goals.filter(g=>g.group==="money"&&g.target>0).map(goal=><GoalCard key={goal.key} goal={goal} hidden={hidden} onEdit={()=>onEdit("money")} onInvest={onInvest}/>)}</div></div>}
  {filter!=="money"&&goals.some(g=>g.group==="invest"&&g.target>0)&&<div className="goal-section"><div className="mini-heading"><div><h2>Investing & income</h2><p>Track portfolio value and estimated annual dividend income.</p></div><Button variant="text" icon="edit" onClick={()=>onEdit("invest")}>Edit goals</Button></div><div className="goal-market-grid">{["Nigeria","International"].filter(market=>goals.some(g=>g.market===market&&g.target>0)).map(market=><div key={market} className="goal-market-group"><h3><span className="market-badge">{market==="Nigeria"?"NGN ₦":"USD $"}</span>{market}</h3>{goals.filter(g=>g.market===market&&g.target>0).map(goal=><GoalCard key={goal.key} goal={goal} hidden={hidden} onEdit={()=>onEdit("invest")} onInvest={onInvest}/>)}</div>)}</div></div>}
  <div className="panel informative-note"><Icon name="info"/><div><h3>Keep your progress in perspective</h3><p>Portfolio goals track the values you record, and dividend goals use available gross dividend estimates. Recorded dividend payments are shown in Invest, separately from estimates.</p></div></div>
 </section>;
}
