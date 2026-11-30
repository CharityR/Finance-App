import type {SupabaseClient} from "@supabase/supabase-js";
import {emptyDashboard,applyAction,StoreError} from "./state";
import type {DashboardData} from "./finance";
import {referenceRates} from "./fx";
export async function readBeta(client:SupabaseClient,id:string){
 const [{data,error},fx]=await Promise.all([client.from("kovault_beta_state").select("payload,revision").eq("user_id",id).maybeSingle(),referenceRates()]);
 if(error)throw new StoreError("Could not load your test records.",503);
 const payload=(data?.payload??emptyDashboard()) as DashboardData;if(fx)payload.settings={...payload.settings,...fx};return {payload,revision:data?.revision as number|undefined};
}
export async function saveBeta(client:SupabaseClient,id:string,action:unknown){
 const current=await readBeta(client,id),payload=applyAction(current.payload,action);
 if(current.revision===undefined){const {error}=await client.from("kovault_beta_state").insert({user_id:id,payload,revision:1});if(error)throw new StoreError("Could not save. Reload and try again.",409);}
 else{const {data,error}=await client.from("kovault_beta_state").update({payload,revision:current.revision+1}).eq("user_id",id).eq("revision",current.revision).select("revision").maybeSingle();if(error||!data)throw new StoreError("Records changed in another tab. Reload and try again.",409);}
 return payload;
}
