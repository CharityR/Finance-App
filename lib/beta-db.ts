import type {SupabaseClient} from "@supabase/supabase-js";
import {emptyDashboard,applyAction,StoreError} from "./state";
import {todayInLagos,type DashboardData} from "./finance";
import {referenceRates} from "./fx";
import {getMarketQuote} from "./market-provider";
import {validatedFixtureAction} from "./fixtures";
import {isCustomId} from "./investments";
import type {MarketQuote} from "./quotes";
import {captureWealth} from "./wealth-history";
export async function readBeta(client:SupabaseClient,id:string){
 const [{data,error},fx]=await Promise.all([client.from("kovault_beta_state").select("payload,revision").eq("user_id",id).maybeSingle(),referenceRates()]);
 if(error)throw new StoreError("Could not load your test records.",503);
 const payload=(data?.payload??emptyDashboard()) as DashboardData;if(fx)payload.settings={...payload.settings,...fx};return {payload,revision:data?.revision as number|undefined};
}
export async function saveBeta(client:SupabaseClient,id:string,action:unknown){
 const current=await readBeta(client,id),parsed=validatedFixtureAction(action),quotes:Record<string,MarketQuote>={};
 if(!parsed)throw new StoreError("Check your test entry.");
 if(parsed.kind==="wealth.checkin"&&(!current.payload.holdings.length||current.payload.wealthHistory?.at(-1)?.date===todayInLagos()))return current.payload;
 if(parsed.kind==="investment.autoSave"&&parsed.manualPriceMinor===null){
   try{quotes[parsed.instrumentId]=await getMarketQuote(parsed.instrumentId);}catch{throw new StoreError("Market price unavailable. Enter a published price manually.",503);}
 }
 if(parsed.kind==="quotes.refresh"){
   const ids=[...new Set(current.payload.holdings.filter(h=>h.instrumentId&&h.unitsMicros!=null&&!isCustomId(h.instrumentId)).map(h=>h.instrumentId!))];
   for(let start=0;start<Math.min(ids.length,12);start+=4){
     await Promise.allSettled(ids.slice(start,Math.min(start+4,12)).map(async instrumentId=>{quotes[instrumentId]=await getMarketQuote(instrumentId);}));
   }
   if(!Object.keys(quotes).length)throw new StoreError("No market quotes are available right now.",503);
 }
 const changed=applyAction(current.payload,action,quotes);
 const payload=parsed.kind==="beta.reset"?changed:captureWealth(changed);
 if(current.revision===undefined){const {error}=await client.from("kovault_beta_state").insert({user_id:id,payload,revision:1});if(error)throw new StoreError("Could not save. Reload and try again.",409);}
 else{const {data,error}=await client.from("kovault_beta_state").update({payload,revision:current.revision+1}).eq("user_id",id).eq("revision",current.revision).select("revision").maybeSingle();if(error||!data)throw new StoreError("Records changed in another tab. Reload and try again.",409);}
 return payload;
}
