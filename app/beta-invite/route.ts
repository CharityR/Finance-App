import {NextResponse} from "next/server";
import {INVITE_COOKIE,validInvitation} from "../../lib/beta-invitation";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const token=new URL(request.url).searchParams.get("code");
 const valid=validInvitation(token);
 const response=NextResponse.redirect(new URL(valid?"/?mode=register":"/?message=This+beta+invitation+is+invalid.",request.url));
 response.headers.set("Cache-Control","no-store");
 response.headers.set("Referrer-Policy","no-referrer");
 if(valid)response.cookies.set(INVITE_COOKIE,token,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:60*60*24*30});
 return response;
}
