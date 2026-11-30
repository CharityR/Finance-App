import {betaUser} from "../../../lib/supabase";
import {readBeta,saveBeta} from "../../../lib/beta-db";
import {StoreError} from "../../../lib/state";
import { validatedFixtureAction } from "../../../lib/fixtures";


export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"};
function json(value:unknown,status=200){return Response.json(value,{status,headers});}
function fail(error:unknown){if(error instanceof StoreError)return json({error:error.message},error.status);return json({error:"Something went wrong. Please try again."},500);}
export async function GET(){
  const {client,user}=await betaUser(); if(!user)return json({error:"Sign in to view your money."},401);
  try{return json(await readBeta(client,user.id).then(r=>r.payload));}catch(error){return fail(error);}
}
export async function POST(request:Request){
  const {client,user}=await betaUser(); if(!user)return json({error:"Sign in to continue."},401);
  const origin=request.headers.get("origin");
  const fetchSite=request.headers.get("sec-fetch-site");
  if((fetchSite&&fetchSite!=="same-origin"&&fetchSite!=="none")||(origin&&fetchSite!=="same-origin"&&origin!==new URL(request.url).origin))return json({error:"Request origin not permitted."},403);
  if(request.headers.get("content-type")?.split(";")[0]?.trim()!=="application/json")return json({error:"Invalid request format."},415);
  if(Number(request.headers.get("content-length")||0)>12000)return json({error:"Request is too large."},413);
  try{
    const raw=await request.text(); if(raw.length>12000)return json({error:"Request is too large."},413);
    let body:unknown;try{body=JSON.parse(raw);}catch{return json({error:"Invalid request."},400);}
    const fixture=validatedFixtureAction(body);
    if(!fixture)return json({error:"Check your sample entry. This private beta is for fictional test records only."},400);
    return json(await saveBeta(client,user.id,fixture));
  }catch(error){return fail(error);}
}
