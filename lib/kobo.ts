import type {Instrument} from "./investments";
import {parseDividendHistory,type MarketQuote,type DividendSnapshot} from "./quotes";

export function parseKoboDividends(raw:unknown,asOf:string):DividendSnapshot|null{
  if(!raw||typeof raw!=="object")return null;
  const data=raw as {success?:boolean;history?:unknown[]};
  if(!data.success||!Array.isArray(data.history))return null;
  const seen=new Set<string>();
  const rows=data.history.map(item=>{
    if(!item||typeof item!=="object")return null;
    const r=item as Record<string,unknown>;
    if(r.currency!=="NGN")return null;
    const key=`${r.ex_dividend_date??r.pay_date}:${r.dividend_per_share}`;
    if(seen.has(key))return false;
    seen.add(key);
    return {date:r.pay_date,amount:r.dividend_per_share};
  });
  if(rows.some(r=>r===null))return null;
  const result=parseDividendHistory(rows.filter(r=>r!==false),asOf);
  return result?{...result,source:"kobo"}:null;
}

export type KoboRow={instrument:Instrument;quote:MarketQuote|null};
export function parseKoboStocks(raw:unknown):KoboRow[]{
  if(!raw||typeof raw!=="object"||!Array.isArray((raw as {stocks?:unknown}).stocks))throw new Error("NGX data unavailable.");
  const data=raw as {stocks:unknown[];as_of?:unknown};
  const rows=new Map<string,KoboRow>();
  for(const entry of data.stocks){
    if(!entry||typeof entry!=="object")continue;
    const r=entry as Record<string,unknown>;
    if(typeof r.symbol!=="string"||!/^[A-Z0-9][A-Z0-9.-]{0,19}$/.test(r.symbol))continue;
    const id=`NGX:${r.symbol}`;
    const instrument:Instrument={id,symbol:r.symbol,name:typeof r.name==="string"&&r.name.trim()?r.name.trim().slice(0,90):r.symbol,market:"local",currency:"NGN",type:"Stock",exposure:typeof r.sector==="string"?r.sector.slice(0,90):"Unclassified NGX security"};
    const price=typeof r.current_price==="number"?Math.round(r.current_price*100):0;
    const date=typeof r.trade_date==="string"?r.trade_date.slice(0,10):null;
    const asOf=date&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))?date:null;
    const quote:MarketQuote|null=Number.isSafeInteger(price)&&price>0&&price<=100_000_000?{instrumentId:id,currency:"NGN",priceMinor:price,source:"kobo",asOf,dividend:null}:null;
    rows.set(id,{instrument,quote});
  }
  if(!rows.size)throw new Error("NGX data unavailable.");
  return [...rows.values()];
}
