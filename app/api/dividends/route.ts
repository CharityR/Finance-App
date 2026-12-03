import {betaUser} from "../../../lib/supabase";
import {getDividendAnnouncements} from "../../../lib/market-provider";
export const dynamic="force-dynamic";
export async function GET(){const headers={"Cache-Control":"private, no-store"};const {user}=await betaUser();if(!user)return Response.json({error:"Sign in required."},{status:401,headers});try{return Response.json(await getDividendAnnouncements(),{headers});}catch{return Response.json({error:"Dividend feed unavailable."},{status:503,headers});}}
