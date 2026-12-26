import {todayInLagos,type GoalKey} from "./finance";

export function goalPlan(key:GoalKey,current:number|null,target:number,date:string|null|undefined,today=todayInLagos()){
 if(!date||target<=0)return null;
 const days=Math.round((Date.parse(date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
 if(!Number.isFinite(days))return null;
 const remaining=current===null?null:Math.max(0,target-current);
 const [ty,tm,td]=today.split("-").map(Number),[dy,dm,dd]=date.split("-").map(Number);
 const monthDelta=(dy-ty)*12+dm-tm,endOfMonth=new Date(Date.UTC(dy,dm,0)).getUTCDate();
 const months=days>0?Math.max(1,monthDelta+Number(dd>Math.min(td,endOfMonth))):0;
 const dividend=key==="localDividend"||key==="intlDividend";
 return {date,days,months,remaining,monthly:remaining!==null&&months>0&&!dividend?Math.ceil(remaining/months):null,
   contribution:key==="savings"||key==="emergency",status:remaining===0?"reached":days<0?"past":days===0?"today":"upcoming"} as const;
}

/** Count monthly deposits from next month through the deadline month. */
export function savingsSchedule(current:number|null,target:number,date:string|null|undefined,today=todayInLagos()){
 const plan=goalPlan("savings",current,target,date,today);
 if(!plan||plan.days<=0||plan.remaining===null||plan.remaining===0)return null;
 const [year,month]=today.split("-").map(Number);
 const [endYear,endMonth]=plan.date.split("-").map(Number);
 const months=Math.max(1,(endYear-year)*12+endMonth-month);
 return {months,monthly:Math.ceil(plan.remaining/months)};
}

type FundingGoal={key:string;current:number|null;target:number;deadline?:string|null};

export function monthlyGoalFunding(goals:FundingGoal[],budget:number|null,today=todayInLagos()){
 let monthly=0,scheduled=0,unscheduled=0;
 for(const goal of goals){
   if((goal.key!=="savings"&&goal.key!=="emergency")||goal.target<=0||
     (goal.current!==null&&goal.current>=goal.target))continue;
   const schedule=savingsSchedule(goal.current,goal.target,goal.deadline,today);
   if(schedule){monthly+=schedule.monthly;scheduled++;}
   else unscheduled++;
 }
 return {monthly,scheduled,unscheduled,spare:budget===null||scheduled===0?null:budget-monthly};
}
