const env=process.env;
import {instrumentFor,isCatalogId,searchCatalog,type Instrument} from "./investments";
import {parseFinnhubQuote,parseDividendHistory,type MarketQuote} from "./quotes";
import {parseFinnhubDividendMetric} from "./finnhub-dividend";
import {parseAnnouncements} from "./dividend-announcements";
import {parseKoboStocks,parseKoboDividends,type KoboRow} from "./kobo";

const finnhubEnabled=()=>env.FINNHUB_DATA_LICENSED==="true"&&Boolean(env.FINNHUB_API_KEY);
const koboEnabled=()=>env.KOBO_DATA_LICENSED==="true"&&Boolean(env.KOBO_API_KEY);
export function marketDataConfigured(){return finnhubEnabled()||koboEnabled();}
let koboCache:{expires:number;rows:KoboRow[]}|null=null;
let pendingKobo:Promise<KoboRow[]>|null=null;
async function ngxCatalog():Promise<KoboRow[]>{
 if(koboCache&&koboCache.expires>Date.now())return koboCache.rows;
 if(pendingKobo)return pendingKobo;
 const key=env.KOBO_API_KEY;if(!key)throw new Error("NGX provider not connected.");
 pendingKobo=(async()=>{const r=await fetch("https://koboterminal.com/api/ngxdata/stocks",{headers:{"X-API-Key":key,Accept:"application/json"},signal:AbortSignal.timeout(10000),next:{revalidate:1800}});if(!r.ok)throw new Error("NGX data unavailable.");const rows=parseKoboStocks(await r.json());koboCache={expires:Date.now()+30*60_000,rows};return rows;})();
 try{return await pendingKobo;}finally{pendingKobo=null;}
}
async function finnhub(path:string,params:Record<string,string>){const key=env.FINNHUB_API_KEY;if(!key)throw new Error("Provider not connected.");const url=new URL(`https://finnhub.io/api/v1/${path}`);for(const [name,value] of Object.entries(params))url.searchParams.set(name,value);const response=await fetch(url,{headers:{"X-Finnhub-Token":key,"Accept":"application/json"},signal:AbortSignal.timeout(6000)});if(!response.ok){if(path==="stock/dividend"||path==="stock/metric")console.warn("Finnhub dividend endpoint unavailable",path,response.status);throw new Error("Provider data unavailable.");}return response.json();}
let catalogCache:{expires:number;instruments:Instrument[]}|null=null;
async function usCatalog():Promise<Instrument[]>{if(catalogCache&&catalogCache.expires>Date.now())return catalogCache.instruments;const raw=await finnhub("stock/symbol",{exchange:"US",currency:"USD"});if(!Array.isArray(raw))throw new Error("Symbol data unavailable.");const list:Instrument[]=[];for(const row of raw){if(!row||typeof row!=="object")continue;const {symbol,description,currency,type}=row as {symbol?:unknown;description?:unknown;currency?:unknown;type?:unknown};if(typeof symbol!=="string"||!/^\w[A-Z0-9.-]{0,14}$/.test(symbol)||symbol!==symbol.toUpperCase()||currency!=="USD"||typeof description!=="string")continue;const name=description.trim().slice(0,90);if(!name)continue;const id=`US:${symbol}`;if(!instrumentFor(id))continue;list.push({id,symbol,name,market:"international",currency:"USD",type:type==="ETF"?"ETF":type==="Common Stock"?"Stock":"Other",exposure:"Provider-listed · exposure unavailable"});}catalogCache={expires:Date.now()+600_000,instruments:list};return list;}
export async function searchInvestments(query:string){const local=searchCatalog(query);if(!marketDataConfigured()||query.trim().length<2)return {results:local.slice(0,30),providerAvailable:false};const lists=await Promise.allSettled([finnhubEnabled()?usCatalog():Promise.reject(),koboEnabled()?ngxCatalog().then(r=>r.map(x=>x.instrument)):Promise.reject()]);const words=query.toLowerCase().trim().split(/\s+/);const matches=lists.flatMap(r=>r.status==="fulfilled"?r.value:[]).filter(i=>words.every(w=>`${i.symbol} ${i.name}`.toLowerCase().split(/[^a-z0-9.-]+/).some(t=>t.startsWith(w))));const merged=new Map([...local,...matches].map(i=>[i.id,i]));return {results:[...merged.values()].sort((a,b)=>Number(b.symbol.toLowerCase()===query.toLowerCase())-Number(a.symbol.toLowerCase()===query.toLowerCase())).slice(0,30),providerAvailable:lists.some(r=>r.status==="fulfilled")};}
// Only the public security symbol is transmitted to the optional data provider.
// Sample positions, user identities, purchase prices and quantities remain local.
const quotesCache=new Map<string,{expires:number;quote:MarketQuote}>();
export async function getMarketQuote(instrumentId:string):Promise<MarketQuote>{
 const instrument=instrumentFor(instrumentId);
 if(!instrument||(instrument.market==="local"?!koboEnabled():!finnhubEnabled()))throw new Error("Market data not enabled.");
 const cached=quotesCache.get(instrumentId);
 if(cached&&cached.expires>Date.now())return cached.quote;
 const quote=await fetchMarketQuote(instrumentId);
 if(quotesCache.size>=500)quotesCache.clear();
 quotesCache.set(instrumentId,{expires:Date.now()+120_000,quote});
 return quote;
}
async function fetchMarketQuote(instrumentId:string):Promise<MarketQuote>{
 const instrument=instrumentFor(instrumentId);if(!instrument)throw new Error("Unknown investment.");
 if(!marketDataConfigured())throw new Error("Market data not enabled.");
 const key=env.FINNHUB_API_KEY;
 if(instrument.market==="local"){if(!koboEnabled())throw new Error("NGX provider not enabled.");const row=(await ngxCatalog()).find(r=>r.instrument.id===instrumentId);if(!row?.quote)throw new Error("NGX quote unavailable.");const dividend=await fetch(`https://koboterminal.com/api/ngxdata/dividends/${encodeURIComponent(instrument.symbol)}`,{headers:{"X-API-Key":env.KOBO_API_KEY!,Accept:"application/json"},signal:AbortSignal.timeout(6000),next:{revalidate:86400}}).then(r=>r.ok?r.json():null).then(r=>parseKoboDividends(r,new Date().toISOString())).catch(()=>null);return {...row.quote,dividend};}
 if(!key||!finnhubEnabled())throw new Error("US provider not enabled.");
 if(!isCatalogId(instrumentId)&&!(await usCatalog()).some(i=>i.id===instrumentId))throw new Error("Unverified US security.");
 const to=new Date(),from=new Date(to);from.setUTCFullYear(from.getUTCFullYear()-1);const iso=(d:Date)=>d.toISOString().slice(0,10);
 const [raw,history]=await Promise.all([finnhub("quote",{symbol:instrument.symbol}),finnhub("stock/dividend",{symbol:instrument.symbol,from:iso(from),to:iso(to)}).then(d=>parseDividendHistory(d,iso(to))).catch(()=>null)]);
 let dividend=history;
 if(!dividend){const annualMinor=await finnhub("stock/metric",{symbol:instrument.symbol,metric:"all"}).then(parseFinnhubDividendMetric).catch(()=>null);if(annualMinor!==null)dividend={annualMinor,frequency:null,source:"finnhub",asOf:iso(to)};}
 return {...parseFinnhubQuote(instrumentId,raw),dividend};
}

export async function getDividendAnnouncements(){if(!koboEnabled())throw Error("Dividend provider not enabled.");const r=await fetch("https://koboterminal.com/api/ngxdata/dividends-calendar?limit=500",{headers:{"X-API-Key":env.KOBO_API_KEY!,Accept:"application/json"},signal:AbortSignal.timeout(10000),next:{revalidate:21600}});if(!r.ok)throw Error("Dividend data unavailable.");return parseAnnouncements(await r.json());}

export async function portfolioNews(ids:string[]){const eligible=ids.map(instrumentFor).filter((i):i is Instrument=>!!i);const today=new Date().toISOString().slice(0,10),from=new Date(Date.now()-7*86400000).toISOString().slice(0,10);const local=eligible.filter(i=>i.market==="local"),us=eligible.filter(i=>i.market==="international");const index=Math.floor(Date.parse(today)/86400000);const one=us.length?us[index%us.length]:null;
 const safe=(headline:unknown,url:unknown,source:unknown,date:unknown,symbol:string)=>{if(typeof headline!=="string"||typeof url!=="string"||typeof date!=="string"||date.slice(0,10)<from||date.slice(0,10)>today)return null;try{if(new URL(url).protocol!=="https:")return null;}catch{return null;}return {headline:headline.slice(0,200),url,source:typeof source==="string"?source.slice(0,60):"Market news",date:date.slice(0,10),symbol};};
 const [a,b]=await Promise.all([local.length&&koboEnabled()?fetch("https://koboterminal.com/api/news",{headers:{"X-API-Key":env.KOBO_API_KEY!},next:{revalidate:21600},signal:AbortSignal.timeout(6000)}).then(r=>r.ok?r.json():null).catch(()=>null):null,one&&finnhubEnabled()?finnhub("company-news",{symbol:one.symbol,from,to:today}).catch(()=>null):null]);
 const result=[];if(a&&Array.isArray((a as {news?:unknown}).news)){for(const row of (a as {news:Record<string,unknown>[]}).news){if(typeof row?.title!=="string")continue;const title=row.title.toLowerCase();const match=local.find(i=>title.split(/[^a-z0-9]+/).includes(i.symbol.toLowerCase())||(i.name.length>4&&title.includes(i.name.toLowerCase())));if(match){const item=safe(row.title,row.link,row.source,row.published_at,match.symbol);if(item)result.push(item);}}}
 if(one&&Array.isArray(b)){for(const row of b){if(!row||typeof row!=="object"||typeof row.datetime!=="number"||!Number.isFinite(row.datetime)||row.datetime<=0||row.datetime>4102444800)continue;const item=safe(row.headline,row.url,row.source,new Date(row.datetime*1000).toISOString(),one.symbol);if(item)result.push(item);}}
 return result.sort((a,b)=>b.date.localeCompare(a.date))[0]??null;
}
