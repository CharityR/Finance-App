"use server";
import {supabase,betaUser} from "../lib/supabase";
import {redirect} from "next/navigation";
import {cookies} from "next/headers";
export async function login(form:FormData){
 (await cookies()).delete("kovault-recovery");
 const email=String(form.get("email")??"").trim().toLowerCase(),password=String(form.get("password")??"");
 const client=await supabase();
 const {error}=await client.auth.signInWithPassword({email,password});
 if(error)redirect("/?message=Unable+to+sign+in.+Check+your+email+and+password.");
 redirect("/");
}
export async function register(form:FormData){
 (await cookies()).delete("kovault-recovery");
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
export async function requestPasswordReset(form:FormData){
 const email=String(form.get("email")??"").trim().toLowerCase();
 const allowed=(process.env.KOVAULT_BETA_EMAILS??"").split(",").map(v=>v.trim().toLowerCase());
 const origin=process.env.KOVAULT_APP_URL;
 if(origin&&allowed.includes(email)){
   const client=await supabase();
   const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:origin+"/auth/callback"});
   if(error)redirect("/forgot-password?message=Could+not+send+the+reset+email.+Please+try+again+later.");
   (await cookies()).set("kovault-recovery","1",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:3600});
 }
 redirect("/forgot-password?message=If+your+invited+account+exists,+check+your+email+for+a+reset+link.+Open+it+in+this+browser.");
}
export async function updatePassword(form:FormData){
 const {client,user}=await betaUser();
 if(!user)redirect("/forgot-password?message=Request+a+new+password+reset+link.");
 const password=String(form.get("password")??""),confirm=String(form.get("confirm")??"");
 if(password.length<12||password!==confirm)redirect("/reset-password?message=Use+at+least+12+characters+and+matching+passwords.");
 const {error}=await client.auth.updateUser({password});
 if(error)redirect("/reset-password?message=Could+not+update+password.+Try+a+new+password+or+request+another+link.");
 await client.auth.signOut({scope:"global"});
 redirect("/?message=Password+updated.+Sign+in+with+your+new+password.");
}
