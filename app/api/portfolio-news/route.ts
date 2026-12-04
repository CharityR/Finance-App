import {betaUser} from "../../../lib/supabase";
import {readBeta} from "../../../lib/beta-db";
import {portfolioNews} from "../../../lib/market-provider";
export const dynamic="force-dynamic";
export async function GET(){const headers={"Cache-Control":"private, no-store"};const {user,client}=await betaUser();if(!user)return Response.json({error:"Sign in required."},{status:401,headers});try{const {payload}=await readBeta(client,user.id);const ids=[...new Set(payload.holdings.filter(h=>h.amountMinor>0&&h.instrumentId).map(h=>h.instrumentId!))];return Response.json({item:await portfolioNews(ids)},{headers});}catch{return Response.json({item:null},{headers});}}
