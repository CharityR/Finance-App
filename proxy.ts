import {createServerClient} from "@supabase/ssr";
import {NextResponse,type NextRequest} from "next/server";
export async function proxy(request:NextRequest){
 let response=NextResponse.next({request});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key||!request.cookies.getAll().some(c=>c.name.startsWith("sb-")&&c.name.includes("-auth-token")))return response;
 const client=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll:values=>{for(const c of values)request.cookies.set(c.name,c.value);response=NextResponse.next({request});for(const c of values)response.cookies.set(c.name,c.value,c.options);}}});
 try{await client.auth.getUser()}catch{console.warn("KoVault session refresh unavailable");}
 response.headers.set("Cache-Control","private, no-store");return response;
}
export const config={matcher:["/","/api/:path*","/reset-password"]};
