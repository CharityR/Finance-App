import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {supabase} from "../../../lib/supabase";
import {INVITE_COOKIE,validInvitation} from "../../../lib/beta-invitation";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const origin=process.env.KOVAULT_APP_URL;
 const base=new URL(request.url).origin;
 function reply(message?:string,register=false){const url=new URL("/",base);if(register)url.searchParams.set("mode","register");if(message)url.searchParams.set("message",message);const response=NextResponse.redirect(url,303);response.headers.set("Cache-Control","no-store");return response;}
 const header=request.headers.get("origin"),referer=request.headers.get("referer");
 if(header!==base&&(!referer||!referer.startsWith(base+"/")||header))return reply("Please reopen KoVault and try again.");
 let creating=false;
 try{
  const form=await request.formData();creating=form.get("mode")==="register";
  const email=String(form.get("email")??"").trim().toLowerCase(),password=String(form.get("password")??"");
  if(!email||!password||email.length>254||password.length>256)return reply("Enter a valid email and password.",creating);
  const jar=await cookies();jar.delete("kovault-recovery");const client=await supabase();
  if(creating){
   const invitation=jar.get(INVITE_COOKIE)?.value,allowed=(process.env.KOVAULT_BETA_EMAILS??"").split(",").map(v=>v.trim().toLowerCase()).includes(email);
   if(!allowed&&!validInvitation(invitation))return reply("Open your original beta invitation link to register.",true);
   if(password.length<12)return reply("Choose a password with at least 12 characters.",true);
   if(!origin)return reply("Registration is temporarily unavailable.",true);
   const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:origin+"/auth/callback",...(validInvitation(invitation)?{data:{kovault_invitation:invitation}}:{})}});
   if(error){console.warn("KoVault signup",error.code??"unknown",error.status??0);if(error.status===429)return reply("Check your inbox and spam. Wait at least 60 seconds before trying again.",true);return reply("Could not create account. If you already registered, try signing in or resetting your password.",true);}
   if(data.session)return reply();
   return reply("Check your email and spam folder to verify your account, then sign in.");
  }
  const {error}=await client.auth.signInWithPassword({email,password});
  if(error){console.warn("KoVault login",error.code??"unknown",error.status??0);if(error.code==="email_not_confirmed")return reply("Verify your email first, or resend the verification email.");if(error.status===429)return reply("Too many attempts. Wait a moment and try again.");return reply("Email or password is incorrect. Try again or reset your password.");}
  return reply();
 }catch(e){console.warn("KoVault auth request failed",e instanceof Error?e.name:"unknown");return reply("Could not connect to KoVault. Please try again.",creating);}
}
