import type {Holding} from "./finance";

// A listed security is one portfolio position even if multiple lots were saved.
// Distinct deposits, funds and bonds retain their separate contract records.
export function groupHoldings<T>(rows:T[],holding:(row:T)=>Holding):T[][]{
  const groups=new Map<string,T[]>();
  for(const row of rows){
    const h=holding(row),key=h.category==="Investments"&&h.instrumentId?"security:"+h.instrumentId:"record:"+h.id;
    const group=groups.get(key);
    if(group)group.push(row);else groups.set(key,[row]);
  }
  return [...groups.values()];
}
