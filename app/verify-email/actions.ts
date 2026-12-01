"use server";
import {supabase} from "../../lib/supabase";
import {redirect} from "next/navigation";
export async function resendVerification(form:FormData){
 const email=String(form.get("email")??"").trim().toLowerCase();
 const origin=process.env.KOVAULT_APP_URL;
 if(email&&origin){const client=await supabase();const {error}=await client.auth.resend({type:"signup",email,options:{emailRedirectTo:origin+"/auth/callback"}});if(error?.status===429)redirect("/verify-email?message=Please+wait+at+least+60+seconds+before+requesting+another+email.");}
 redirect("/verify-email?message=If+your+account+needs+verification,+check+your+inbox+and+spam.+Already+verified%3F+Sign+in.");
}
