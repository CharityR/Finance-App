"use server";
import {supabase} from "../../../lib/supabase";
import {redirect} from "next/navigation";
import {cookies} from "next/headers";
export async function confirmEmail(form:FormData){
 const token_hash=String(form.get("token_hash")??"").trim();
 if(!token_hash||token_hash.length>256)redirect("/?message=Invalid+confirmation+link.+Try+signing+in+or+request+a+new+email.");
 const client=await supabase();
 const {error}=await client.auth.verifyOtp({token_hash,type:"email"});
 if(error)redirect("/?message=This+confirmation+link+has+expired+or+already+been+used.+Try+signing+in.+If+needed,+request+a+new+verification+email.");
 (await cookies()).delete("kovault-recovery");
 redirect("/");
}
