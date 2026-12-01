import {todayInLagos,transactionNaira,type Transaction} from "./finance";
export type Period="month"|"last-month"|"quarter"|"year"|"all"|"custom";
export function periodBounds(period:Period,from="",to="",today=todayInLagos()){
 const [y,m]=today.split("-").map(Number),iso=(d:Date)=>d.toISOString().slice(0,10);
 if(period==="custom")return {from,to};
 if(period==="all")return {from:"",to:today};
 if(period==="last-month")return {from:iso(new Date(Date.UTC(y,m-2,1))),to:iso(new Date(Date.UTC(y,m-1,0)))};
 return {from:period==="year"?y+"-01-01":period==="quarter"?iso(new Date(Date.UTC(y,Math.floor((m-1)/3)*3,1))):today.slice(0,7)+"-01",to:today};
}
export function inPeriod(date:string,b:{from:string;to:string}){return (!b.from||date>=b.from)&&(!b.to||date<=b.to);}
export function activitySummary(rows:Transaction[]){let income=0,expense=0;const categories:Record<string,number>={};for(const t of rows){const n=transactionNaira(t);if(t.type==="income")income+=n;else{expense+=n;categories[t.category]=(categories[t.category]??0)+n;}}return {income,expense,net:income-expense,categories:Object.entries(categories).sort((a,b)=>b[1]-a[1])};}
