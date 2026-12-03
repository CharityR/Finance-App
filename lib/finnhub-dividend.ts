// Finnhub basic financials supplies a trailing twelve-month cash dividend per share.
export function parseFinnhubDividendMetric(raw:unknown):number|null{
 if(!raw||typeof raw!=="object")return null;
 const metric=(raw as {metric?:unknown}).metric;
 if(!metric||typeof metric!=="object")return null;
 const n=(metric as Record<string,unknown>).dividendPerShareTTM;
 if(typeof n!=="number"||!Number.isFinite(n)||n<0)return null;
 const cents=Math.round(n*100);
 return Number.isSafeInteger(cents)&&cents<=100_000_000?cents:null;
}
