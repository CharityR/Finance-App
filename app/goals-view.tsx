"use client";
import {money,progress,type DashboardData,type GoalKey} from "../lib/finance";
import {allGoals,goalCounts,type InvestView,type MoneyGoal} from "../lib/experience";
import {Button,Icon,niceDate} from "./ui";
import {goalPlan,monthlyGoalFunding,savingsSchedule} from "../lib/goal-plan";
import type {Modal} from "./forms";

function GoalCard({goal,hidden,onEdit,onInvest,deadline}:{goal:MoneyGoal;hidden:boolean;onEdit:()=>void;onInvest:(view:InvestView)=>void;deadline?:string|null}){
  const p=progress(goal.current??0,goal.target),reached=goal.target>0&&goal.current!==null&&p.reached;
  const fmt=(v:number)=>hidden?"••••••":money(v,goal.currency);
  const plan=goalPlan(goal.key as GoalKey,goal.current,goal.target,deadline);
  const monthly=plan?.contribution?savingsSchedule(goal.current,goal.target,deadline)?.monthly??null:plan?.monthly??null;
  return <article className={`panel goal new-goal ${goal.color}${reached?" reached":""}`}><div className="new-goal-heading"><span className="goal-icon"><Icon name={reached?"check":goal.icon}/></span><div><h3>{goal.title}</h3><p>{goal.description}</p></div>{reached&&<span className="goal-reached"><Icon name="check"/>Reached</span>}</div><div className="goal-focused-value"><div><strong>{goal.current===null?"—":fmt(goal.current)}</strong><span>{goal.target>0?`of ${fmt(goal.target)}`:"No target set yet"}</span></div><strong className="goal-percentage">{hidden?"••••••":goal.target>0&&goal.current!==null?`${p.percent}%`:"—"}</strong></div><div className="progress-track" role="progressbar" aria-label={`${goal.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(p.percent,100)}><div style={{width:`${p.width}%`}}/></div>{plan&&<div className="goal-plan"><div><span>Target date</span><strong>{niceDate(plan.date)}</strong></div>{plan.status!=="reached"&&(plan.status==="past"||plan.status==="today")?<small>{plan.status==="past"?"Target date passed. Review your plan.":"Your target date is today."}</small>:plan.status!=="reached"&&monthly!==null&&<div><span>{plan.contribution?"Monthly amount to add":"Monthly value increase needed"}</span><strong>{fmt(monthly)}</strong></div>}</div>}<div className="new-goal-footer"><span>{reached?"Target reached":goal.current===null?(goal.key.toLowerCase().includes("dividend")?"Estimate not available yet":"Exchange rate unavailable"):goal.target>0?`${fmt(p.remaining)} left`:"Choose your target"}</span><button className="link-button" onClick={onEdit}>{goal.target>0?"Edit":"Set goal"}</button></div>{goal.current===null&&goal.key.toLowerCase().includes("dividend")&&<button className="link-button goal-yield-link" onClick={()=>onInvest("dividends")}>Review dividend data</button>}</article>;
}
type Props={data:DashboardData;hidden:boolean;open:(modal:Modal)=>void;onInvest:(view:InvestView)=>void};
export default function GoalsScreen({data,hidden,open,onInvest}:Props){
 const goals=allGoals(data).filter(g=>g.target>0),counts=goalCounts(data);
 const onEdit=()=>open({kind:"goals"});
 const budget=data.settings.monthlyGoalBudgetMinor??null;
 const funding=monthlyGoalFunding(goals.map(goal=>({...goal,deadline:data.settings.goalDates?.[goal.key as GoalKey]})),budget);
 const fmt=(amount:number)=>hidden?"••••••":money(amount,"NGN",true);
 return <section id="goals" className="screen goals-screen" aria-label="Goals">
  <div className="view-toolbar"><div className="goals-simple-heading"><h1>My goals</h1>{goals.length>0&&<small>{counts.active-counts.complete} active · {counts.complete} reached</small>}</div><div className="view-toolbar-actions"><Button icon="plus" onClick={onEdit}>Set a goal</Button></div></div>
  {(budget!==null||funding.scheduled>0||funding.unscheduled>0)&&
    <section className="panel goal goal-section" aria-labelledby="monthly-goal-plan">
      <div className="panel-title">
        <h2 id="monthly-goal-plan">Monthly goal plan</h2>
        <button type="button" className="link-button" onClick={()=>open({kind:"goal-budget"})}>
          {budget===null?"Set monthly budget":"Edit budget"}
        </button>
      </div>
      <div className="goal-plan">
        {funding.scheduled>0&&<div><span>Needed for dated cash goals</span><strong>{fmt(funding.monthly)}</strong></div>}
        {budget!==null&&<div><span>Available for goals</span><strong>{fmt(budget)}</strong></div>}
        {funding.spare!==null&&!hidden&&<div>
          <span>{funding.spare<0?"Monthly shortfall":funding.spare===0?"Plan uses your full budget":"Left in your monthly budget"}</span>
          <strong>{fmt(Math.abs(funding.spare))}</strong>
        </div>}
        {funding.unscheduled>0&&<small>{funding.unscheduled===1?"One cash goal needs a future date or a current balance. It’s":"Some cash goals need future dates or current balances. They’re"} outside this total.</small>}
        <small>Includes savings and emergency-fund contributions. No interest assumed.</small>
      </div>
    </section>}
  {goals.length?<div className="goal-grid-focused goals-unified-grid">{goals.map(goal=><GoalCard key={goal.key} goal={goal} deadline={data.settings.goalDates?.[goal.key as GoalKey]} hidden={hidden} onEdit={()=>open({kind:"goals",goalKey:goal.key as GoalKey})} onInvest={onInvest}/>)}</div>:<div className="panel goals-intro"><div className="goals-intro-symbol"><Icon name="target"/></div><div><h2>No goals yet</h2><p>Set a savings, net-worth or investment target.</p></div></div>}
 </section>;
}
