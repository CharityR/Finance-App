import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
export async function supabase(){
 const jar=await cookies();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw new Error("Beta configuration is incomplete.");
 return createServerClient(url,key,{cookies:{getAll:()=>jar.getAll(),setAll:values=>{try{for(const c of values)jar.set(c.name,c.value,c.options)}catch{}}}});
}
export async function betaUser(){
 const client=await supabase();
 const {data:{user}}=await client.auth.getUser();
 if(!user?.email||!user.email_confirmed_at)return {client,user:null,hasSession:!!user};
 const {data,error}=await client.from("kovault_beta_invites").select("email").eq("email",user.email.toLowerCase()).maybeSingle();
 if(error||!data)return {client,user:null,hasSession:true};
 return {client,user,hasSession:true};
}
