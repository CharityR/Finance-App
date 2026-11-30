"use server";
import {supabase} from "../lib/supabase";
import {redirect} from "next/navigation";
export async function login(form:FormData){
 const email=String(form.get("email")??"").trim().toLowerCase(),password=String(form.get("password")??"");
 const client=await supabase();
 const {error}=await client.auth.signInWithPassword({email,password});
 if(error)redirect("/?message=Unable+to+sign+in.+Check+your+email+and+password.");
 redirect("/");
}
export async function register(form:FormData){
 const email=String(form.get("email")??"").trim().toLowerCase(),password=String(form.get("password")??"");
 if(!(process.env.KOVAULT_BETA_EMAILS??"").split(",").map(v=>v.trim().toLowerCase()).includes(email))redirect("/?message=Registration+is+limited+to+invited+testers.");
 if(password.length<12)redirect("/?message=Use+at+least+12+characters.");
 const client=await supabase();
 const origin=process.env.KOVAULT_APP_URL;
 if(!origin)redirect("/?message=Registration+is+not+configured.");
 const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:origin+"/auth/callback"}});
 if(error)redirect("/?message=Unable+to+register.+Try+again+later.");
 redirect("/?message=Check+your+email+to+verify+your+account.");
}
export async function logout(){const client=await supabase();await client.auth.signOut();redirect("/");}
