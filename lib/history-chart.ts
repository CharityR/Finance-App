export type ChartPoint={date:string;value:number};
export function historyChange(points:ChartPoint[]){
 const first=points[0],last=points.at(-1);
 if(!first||!last||points.length<2)return null;
 const amount=last.value-first.value;
 return {amount,percent:first.value>0?amount/first.value*100:null};
}
export function historyScale(points:ChartPoint[]){
 const values=points.map(p=>p.value);
 const low=values.length?Math.min(...values):0,high=values.length?Math.max(...values):0;
 const center=(low+high)/2;
 // A minimum 5% vertical window prevents tiny changes looking like crashes.
 const span=Math.max(high-low,Math.abs(center)*0.05,100);
 const step=Math.pow(10,Math.floor(Math.log10(span/2)));
 const grid=Math.max(1,Math.ceil(span/2/step)*step);
 const bottom=Math.floor((center-span/2)/grid)*grid,top=Math.ceil((center+span/2)/grid)*grid;
 return {bottom,top:Math.max(bottom+grid,top)};
}
