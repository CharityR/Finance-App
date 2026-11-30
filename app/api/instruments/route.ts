import {betaUser} from "../../../lib/supabase";
import {searchCatalog} from "../../../lib/investments";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){const {user}=await betaUser();if(!user)return Response.json({error:"Sign in to search investments."},{status:401,headers});const q=(new URL(request.url).searchParams.get("q")??"").trim();if(q.length>60||!(/^[\w .&+-]*$/.test(q)))return Response.json({error:"Enter a public ticker or security name."},{status:400,headers});return Response.json({results:searchCatalog(q),providerAvailable:false},{headers});}
