import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {INVITE_COOKIE,validInvitation} from "./beta-invitation";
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
 if(error)return {client,user:null,hasSession:true};
 if(!data){const cookieToken=(await cookies()).get(INVITE_COOKIE)?.value;const savedToken=user.user_metadata?.kovault_invitation;const token=validInvitation(cookieToken)?cookieToken:typeof savedToken==="string"&&validInvitation(savedToken)?savedToken:undefined;if(!token)return {client,user:null,hasSession:true};const redeemed=await client.rpc("kovault_redeem_beta_invitation",{invitation:token});if(redeemed.error||redeemed.data!==true)return {client,user:null,hasSession:true};}
 return {client,user,hasSession:true};
}
