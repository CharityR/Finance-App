import {supabase} from "../../../lib/supabase";
import {NextResponse} from "next/server";
import {cookies} from "next/headers";
export async function GET(request:Request){
 const code=new URL(request.url).searchParams.get("code");
 if(code){const client=await supabase();const {error}=await client.auth.exchangeCodeForSession(code);if(!error){const jar=await cookies(),recovery=jar.get("kovault-recovery")?.value==="1";jar.delete("kovault-recovery");return NextResponse.redirect(new URL(recovery?"/reset-password":"/",request.url));}}
 return NextResponse.redirect(new URL("/?message=Verification+failed.+Please+try+again.",request.url));
}
