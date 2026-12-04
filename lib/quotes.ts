import {valueForUnits,type Currency,type Holding,type DividendFrequency} from "./finance";
import {instrumentFor} from "./investments";

export type DividendSnapshot={annualMinor:number;frequency:DividendFrequency|null;source:"sample"|"finnhub"|"kobo";asOf:string|null};
export type MarketQuote={instrumentId:string;currency:Currency;priceMinor:number;source:"sample"|"finnhub"|"kobo";asOf:string|null;dividend?:DividendSnapshot|null};
export type QuoteResolver=(instrumentId:string)=>Promise<MarketQuote>;
// Deliberately fictional training prices, not historical or current market quotes.
const SAMPLE_PRICES:Record<string,number>={"NGX:GTCO":5200,"NGX:ZENITHBANK":4600,"NGX:MTNN":24000,"NGX:SEPLAT":250000,"NGX:ARADEL":170000,"US:VOO":45000,"US:VTI":25000,"US:VXUS":6000,"US:VEA":5000,"US:SCHD":2800,"US:VT":10000,"US:TSLA":20000,"US:MSFT":40000,"US:AAPL":18000};
// Example amounts and cadences are invented for testing, not actual issuer figures.
const SAMPLE_DIVIDENDS:Record<string,[number,DividendFrequency|null]>={"NGX:GTCO":[450,"semiannual"],"NGX:ZENITHBANK":[350,"semiannual"],"NGX:MTNN":[1200,"semiannual"],"NGX:SEPLAT":[14000,"quarterly"],"NGX:ARADEL":[7000,"semiannual"],"US:VOO":[900,"quarterly"],"US:VTI":[450,"quarterly"],"US:VXUS":[190,"quarterly"],"US:VEA":[160,"quarterly"],"US:SCHD":[100,"quarterly"],"US:VT":[220,"quarterly"],"US:TSLA":[0,null],"US:MSFT":[300,"quarterly"],"US:AAPL":[100,"quarterly"]};
export function sampleQuote(instrumentId:string):MarketQuote{const instrument=instrumentFor(instrumentId),priceMinor=SAMPLE_PRICES[instrumentId];if(!instrument||!priceMinor)throw new Error("Choose a supported sample investment.");const d=SAMPLE_DIVIDENDS[instrumentId];return {instrumentId,currency:instrument.currency,priceMinor,source:"sample",asOf:null,dividend:d?{annualMinor:d[0],frequency:d[1],source:"sample",asOf:null}:null};}
export const sampleResolver:QuoteResolver=async id=>sampleQuote(id);
export function quantityChoices(id:string){return (instrumentFor(id)?.market==="local"?[1,10,25,50,100,250,500,1000,2000]:[0.1,0.25,0.5,1,2,5,10,20,25,50,100]).map(n=>Math.round(n*1_000_000));}
export function purchasePriceChoices(id:string){const p=sampleQuote(id).priceMinor;return [...new Set([.5,.75,.9,1,1.1,1.25,1.5].map(n=>Math.round(p*n)))];}
export function dividendPerUnitChoices(id:string){const p=sampleQuote(id).priceMinor;return [...new Set([0,.005,.01,.02,.03,.04,.05,.08,.1].map(n=>Math.round(p*n)))];}
export {valueForUnits};
export function unitsLabel(unitsMicros:number){return new Intl.NumberFormat("en-NG",{maximumFractionDigits:6}).format(unitsMicros/1_000_000);}
export function positionPerformance(h:Holding){if(h.unitsMicros==null||h.averageCostMinor==null||h.marketPriceMinor==null)return null;const invested=h.costBasisMinor??valueForUnits(h.unitsMicros,h.averageCostMinor),value=valueForUnits(h.unitsMicros,h.marketPriceMinor),gain=value-invested;return {invested,value,gain,percent:invested>0?gain/invested*100:null};}
export function parseFinnhubQuote(instrumentId:string,raw:unknown):MarketQuote{const instrument=instrumentFor(instrumentId);if(!instrument||instrument.market!=="international"||instrument.currency!=="USD")throw new Error("Unsupported quote market.");if(!raw||typeof raw!=="object")throw new Error("Market quote not available.");const {c,t}=raw as {c?:unknown;t?:unknown};if(typeof c!=="number"||!Number.isFinite(c)||c<=0||c>1_000_000)throw new Error("Market quote not available.");const priceMinor=Math.round(c*100);if(priceMinor<1)throw new Error("Market quote not available.");const asOf=typeof t==="number"&&Number.isFinite(t)&&t>0&&t<4_102_444_800?new Date(t*1000).toISOString():null;return {instrumentId,currency:"USD",priceMinor,source:"finnhub",asOf};}
// A trailing 12-month estimate; missing/empty history is unknown rather than zero.
export {parseDividendHistory} from "./dividend-history";
