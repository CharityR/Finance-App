"use client";
import type {Period} from "../lib/period";
import {todayInLagos} from "../lib/finance";
export function PeriodFilter({period,onPeriod,from,to,onFrom,onTo}:{period:Period;onPeriod:(v:Period)=>void;from:string;to:string;onFrom:(v:string)=>void;onTo:(v:string)=>void}){
 return <div className="period-filter"><label className="field">Period<select value={period} onChange={e=>onPeriod(e.target.value as Period)}><option value="month">This month</option><option value="last-month">Last month</option><option value="quarter">This quarter</option><option value="year">This year</option><option value="all">All time</option><option value="custom">Custom dates</option></select></label>{period==="custom"&&<div className="field-row"><label className="field">From<input type="date" value={from} max={to||todayInLagos()} onChange={e=>onFrom(e.target.value)}/></label><label className="field">To<input type="date" value={to} min={from||undefined} max={todayInLagos()} onChange={e=>onTo(e.target.value)}/></label></div>}</div>;
}
