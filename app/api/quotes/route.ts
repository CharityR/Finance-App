import {betaUser} from "../../../lib/supabase";
import {sampleQuote} from "../../../lib/quotes";
import {instrumentFor} from "../../../lib/investments";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
 const {user}=await betaUser();if(!user)return Response.json({error:"Sign in to view quotes."},{status:401,headers});
 const instrumentId=new URL(request.url).searchParams.get("instrumentId");if(!instrumentId||!instrumentFor(instrumentId))return Response.json({error:"Choose a supported investment."},{status:400,headers});
 try{return Response.json(sampleQuote(instrumentId),{headers});}catch{return Response.json({error:"Quote unavailable; try again later."},{status:503,headers});}
}
