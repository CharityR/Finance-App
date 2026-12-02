"use server";
import {supabase,betaUser} from "../lib/supabase";
import {redirect} from "next/navigation";
import {cookies} from "next/headers";
import {INVITE_COOKIE,validInvitation} from "../lib/beta-invitation";
export async function login(form:FormData){
 (await cookies()).delete("kovault-recovery");
 const email=String(form.get("email")??"").trim().toLowerCase(),password=String(form.get("password")??"");
 const client=await supabase();
 const {error}=await client.auth.signInWithPassword({email,password});
 if(error){
   if(error.code==="email_not_confirmed")redirect("/?message=Verify+your+email+first.+Check+your+inbox+and+spam.");
   if(error.status===429)redirect("/?message=Too+many+attempts.+Please+wait+and+try+again.");
   redirect("/?message=Email+or+password+incorrect.+New+here%3F+Create+your+beta+account+first.+Already+registered%3F+Use+Forgot+password.");
 }
 redirect("/");
}
export async function register(form:FormData){
 (await cookies()).delete("kovault-recovery");
 const email=String(form.get("email")??"").trim().toLowerCase(),password=String(form.get("password")??"");
 if(!(process.env.KOVAULT_BETA_EMAILS??"").split(",").map(v=>v.trim().toLowerCase()).includes(email)&&!validInvitation((await cookies()).get(INVITE_COOKIE)?.value))redirect("/?mode=register&message=Open+your+beta+invitation+link+to+register.");
 if(password.length<12)redirect("/?mode=register&message=Choose+a+password+with+at+least+12+characters.");
 const client=await supabase();
 const origin=process.env.KOVAULT_APP_URL;
 if(!origin)redirect("/?mode=register&message=Registration+is+not+configured.");
 const invitation=(await cookies()).get(INVITE_COOKIE)?.value;
 const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:origin+"/auth/callback",...(validInvitation(invitation)?{data:{kovault_invitation:invitation}}:{})}});
 if(error){
   if(error.code==="weak_password")redirect("/?mode=register&message=Choose+a+stronger+unique+password+with+at+least+12+characters.");
   if(error.status===429)redirect("/?mode=register&message=A+verification+email+may+already+be+on+its+way.+Check+your+inbox+and+spam.+Wait+at+least+60+seconds+before+trying+again.");
   redirect("/?mode=register&message=Registration+could+not+finish.+Check+your+email+address+and+try+again.+If+you+already+registered,+sign+in+or+reset+your+password.");
 }
 if(data.session)redirect("/");
 redirect("/?message=Check+your+inbox+and+spam+for+your+verification+email.+Then+sign+in.");
}
export async function logout(){const client=await supabase();await client.auth.signOut();redirect("/");}
export async function requestPasswordReset(form:FormData){
 const email=String(form.get("email")??"").trim().toLowerCase();
 
 const origin=process.env.KOVAULT_APP_URL;
 if(origin&&email){
   const client=await supabase();
   const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:origin+"/auth/callback"});
   if(error?.status===429)redirect("/forgot-password?message=Too+many+requests.+Please+try+again+later.");
   (await cookies()).set("kovault-recovery","1",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:3600});
 }
 redirect("/forgot-password?message=If+your+account+exists,+check+your+email+for+a+reset+link.+Open+it+in+this+browser.");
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
