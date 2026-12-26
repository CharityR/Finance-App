"use client";
import {useState,type ReactNode} from "react";
import {amountInput,parseAmount,money,monthSummary,todayInLagos,EXPENSE_CATEGORIES,type DashboardData} from "../lib/finance";
import {Button,Icon} from "./ui";
import type {Send} from "./forms";
const budgetMonths=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
// Match the years accepted by budget.save.
const budgetYears=Array.from({length:100},(_,index)=>2000+index);

export default function BudgetScreen({data,hidden,pending,sectionTabs,send}:{data:DashboardData;hidden:boolean;pending:boolean;sectionTabs:ReactNode;send:Send}){
 const [month,setMonth]=useState(todayInLagos().slice(0,7)),[editing,setEditing]=useState(false);
 const [year,monthNumber]=month.split("-");
 function changeMonth(nextYear:string,nextMonth:string){
  setMonth(`${nextYear}-${nextMonth}`);
  setEditing(false);
 }
 const budget=data.budgets?.find(b=>b.month===month),actual=monthSummary(data,month);
 const [income,setIncome]=useState(""),[limit,setLimit]=useState(""),[rows,setRows]=useState<{category:(typeof EXPENSE_CATEGORIES)[number];value:string}[]>([]),[error,setError]=useState("");
 const fmt=(n:number)=>hidden?"••••":money(n,"NGN",true);
 function edit(){setIncome(budget?.plannedIncome==null?"":amountInput(budget.plannedIncome));setLimit(budget?.spendingLimit==null?"":amountInput(budget.spendingLimit));setRows((budget?.categories??[]).filter(c=>EXPENSE_CATEGORIES.includes(c.category as typeof EXPENSE_CATEGORIES[number])).map(c=>({category:c.category as typeof EXPENSE_CATEGORIES[number],value:amountInput(c.limit)})));setError("");setEditing(true);}
 const group=(v:string)=>{const [w,...r]=v.replaceAll(",","").split(".");return w.replace(/\B(?=(\d{3})+(?!\d))/g,",")+(r.length?"."+r.join("."):"");};
 return <section className="screen budget-screen" aria-label="Budget"><div className="view-toolbar">{sectionTabs}<div className="view-toolbar-actions"><select aria-label="Budget month" value={monthNumber} onChange={e=>changeMonth(year,e.target.value)} disabled={pending}>
   {budgetMonths.map((name,index)=><option key={name} value={String(index+1).padStart(2,"0")}>{name}</option>)}
  </select>
  <select aria-label="Budget year" value={year} onChange={e=>changeMonth(e.target.value,monthNumber)} disabled={pending}>
   {budgetYears.map(option=><option key={option} value={option}>{option}</option>)}
  </select><Button icon={budget?"edit":"plus"} onClick={edit}>{budget?"Edit budget":"Set budget"}</Button></div></div>
 <div className="budget-metrics"><article className="panel"><span>Income received</span><strong>{fmt(actual.income)}</strong><small>{budget?.plannedIncome!=null?"Planned: "+fmt(budget.plannedIncome):"No income target"}</small></article><article className="panel"><span>Spent</span><strong>{fmt(actual.expense)}</strong><small>{budget?.spendingLimit!=null?"Budget: "+fmt(budget.spendingLimit):"No spending limit"}</small></article><article className="panel"><span>{budget?.spendingLimit!=null&&actual.expense>budget.spendingLimit?"Over budget":"Left to spend"}</span><strong>{budget?.spendingLimit!=null?fmt(Math.abs(budget.spendingLimit-actual.expense)):"—"}</strong><small>{budget?.spendingLimit==null?"Set a spending limit":"Based on recorded expenses"}</small></article></div>
 {editing?<form className="panel budget-editor" onSubmit={async e=>{e.preventDefault();setError("");try{const action={kind:"budget.save" as const,month,plannedIncome:income.trim()?parseAmount(income,true):null,spendingLimit:limit.trim()?parseAmount(limit,true):null,categories:rows.map(r=>({category:r.category,limit:parseAmount(r.value)}))};const ok=await send(action,"Budget saved.");if(ok)setEditing(false);}catch(e){setError(e instanceof Error?e.message:"Check the amounts.");}}}><h2>Monthly budget · NGN</h2><div className="field-row"><label className="field">Planned income (optional)<input inputMode="decimal" value={income} onChange={e=>setIncome(group(e.target.value))}/></label><label className="field">Spending limit (optional)<input inputMode="decimal" value={limit} onChange={e=>setLimit(group(e.target.value))}/></label></div><h3>Category limits (optional)</h3>{rows.map((r,i)=><div className="budget-category-edit" key={i}><select aria-label="Expense category" value={r.category} onChange={e=>setRows(a=>a.map((x,j)=>j===i?{...x,category:e.target.value as typeof EXPENSE_CATEGORIES[number]}:x))}>{EXPENSE_CATEGORIES.filter(c=>c===r.category||!rows.some(x=>x.category===c)).map(c=><option key={c}>{c}</option>)}</select><input aria-label="Category limit in naira" inputMode="decimal" value={r.value} onChange={e=>setRows(a=>a.map((x,j)=>j===i?{...x,value:group(e.target.value)}:x))} required/><button type="button" className="icon-btn" aria-label="Remove category limit" onClick={()=>setRows(a=>a.filter((_,j)=>j!==i))}><Icon name="close"/></button></div>)}{rows.length<EXPENSE_CATEGORIES.length&&<Button variant="secondary" onClick={()=>{const category=EXPENSE_CATEGORIES.find(c=>!rows.some(r=>r.category===c));if(category)setRows(a=>[...a,{category,value:""}])}}>Add category</Button>}{error&&<p role="alert" className="negative">{error}</p>}<div className="dialog-actions"><Button variant="secondary" onClick={()=>setEditing(false)}>Cancel</Button><Button type="submit" disabled={pending}>Save budget</Button></div></form>:budget?.categories.length?<section className="panel budget-editor"><h2>Category limits</h2>{budget.categories.map(c=>{const spent=actual.categories.find(([name])=>name===c.category)?.[1]??0;return <div className="budget-category" key={c.category}><div><strong>{c.category}</strong><span>{fmt(spent)} / {fmt(c.limit)}</span></div><div className="progress-track"><div style={{width:Math.min(100,spent/c.limit*100)+"%",background:spent>c.limit?"#b84c46":undefined}}/></div><small>{spent>c.limit?"Over by "+fmt(spent-c.limit):fmt(c.limit-spent)+" left"}</small></div>})}</section>:<section className="panel budget-editor"><h2>{budget?"No category limits":"Plan your month"}</h2><p>Recorded expenses automatically count toward your budget.</p><Button variant="secondary" onClick={edit}>{budget?"Add limits":"Set budget"}</Button></section>}
 </section>;
}
