import {referenceRates} from "../../../lib/fx";
export async function GET(){const rates=await referenceRates();return Response.json(rates??{error:"Reference rates unavailable"},{status:rates?200:503,headers:{"Cache-Control":"public, max-age=300"}});}
