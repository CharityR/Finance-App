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
