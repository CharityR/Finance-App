import type {Settings} from "./finance";
export async function referenceRates():Promise<Partial<Settings>|null>{
 try{
  const r=await fetch("https://api.frankfurter.dev/v2/rates?base=NGN&quotes=USD,GBP,EUR",{next:{revalidate:3600},signal:AbortSignal.timeout(8000)});
  if(!r.ok)return null;
  const rows=await r.json() as {base:string;quote:string;rate:number;date:string}[];
  if(!Array.isArray(rows))return null;
  const patch:Partial<Settings>={},dates:string[]=[];
  for(const [symbol,key] of [["USD","usdRate"],["GBP","gbpRate"],["EUR","eurRate"]] as const){
   const row=rows.find(x=>x.base==="NGN"&&x.quote===symbol&&Number.isFinite(x.rate)&&x.rate>0&&/^\d{4}-\d{2}-\d{2}$/.test(x.date));
   if(!row)continue;
   const n=Math.round(100/row.rate);if(n<1||n>1_000_000)continue;
   patch[key]=n;dates.push(row.date);
  }
  return dates.length===3?{...patch,ratesUpdatedAt:dates.sort()[0],rateSource:"frankfurter"}:null;
 }catch{return null;}
}
