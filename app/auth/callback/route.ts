import {supabase} from "../../../lib/supabase";
import {NextResponse} from "next/server";
export async function GET(request:Request){
 const code=new URL(request.url).searchParams.get("code");
 if(code){const client=await supabase();const {error}=await client.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL("/",request.url));}
 return NextResponse.redirect(new URL("/?message=Verification+failed.+Please+try+again.",request.url));
}
