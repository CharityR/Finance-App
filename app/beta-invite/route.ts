import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const response=NextResponse.redirect(new URL("/?mode=register",request.url));
 response.headers.set("Cache-Control","no-store");
 response.headers.set("Referrer-Policy","no-referrer");
 return response;
}
