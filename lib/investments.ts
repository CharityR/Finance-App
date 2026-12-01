import {convertToNaira,valueForUnits,type Currency,type DashboardData,type Holding,type Settings} from "./finance";
import {PRODUCT_LABELS} from "./products";

export type Market = "local" | "international";
export type Instrument = {id:string;symbol:string;name:string;market:Market;currency:Currency;type:"Stock"|"ETF"|"Other";exposure:string};

// A small illustrative security catalog for choosing fictional positions. No live
// price, yield, dividend schedule, or underlying fund constituents are supplied.
export const INSTRUMENTS:Instrument[]=[
  {id:"NGX:GTCO",symbol:"GTCO",name:"GTCO",market:"local",currency:"NGN",type:"Stock",exposure:"Financial services"},
  {id:"NGX:ZENITHBANK",symbol:"ZENITHBANK",name:"Zenith Bank",market:"local",currency:"NGN",type:"Stock",exposure:"Financial services"},
  {id:"NGX:MTNN",symbol:"MTNN",name:"MTN Nigeria",market:"local",currency:"NGN",type:"Stock",exposure:"Telecommunications"},
  {id:"NGX:SEPLAT",symbol:"SEPLAT",name:"Seplat Energy",market:"local",currency:"NGN",type:"Stock",exposure:"Energy"},
  {id:"NGX:ARADEL",symbol:"ARADEL",name:"Aradel Holdings",market:"local",currency:"NGN",type:"Stock",exposure:"Energy"},
  {id:"US:VOO",symbol:"VOO",name:"Vanguard S&P 500 ETF",market:"international",currency:"USD",type:"ETF",exposure:"US broad-market equity"},
  {id:"US:VTI",symbol:"VTI",name:"Vanguard Total Stock Market ETF",market:"international",currency:"USD",type:"ETF",exposure:"US broad-market equity"},
  {id:"US:VXUS",symbol:"VXUS",name:"Vanguard Total International Stock ETF",market:"international",currency:"USD",type:"ETF",exposure:"Ex-US equity"},
  {id:"US:VEA",symbol:"VEA",name:"Vanguard FTSE Developed Markets ETF",market:"international",currency:"USD",type:"ETF",exposure:"Ex-US equity"},
  {id:"US:SCHD",symbol:"SCHD",name:"Schwab U.S. Dividend Equity ETF",market:"international",currency:"USD",type:"ETF",exposure:"US dividend equity"},
  {id:"US:VT",symbol:"VT",name:"Vanguard Total World Stock ETF",market:"international",currency:"USD",type:"ETF",exposure:"Global equity"},
  {id:"US:TSLA",symbol:"TSLA",name:"Tesla",market:"international",currency:"USD",type:"Stock",exposure:"Consumer discretionary"},
  {id:"US:MSFT",symbol:"MSFT",name:"Microsoft",market:"international",currency:"USD",type:"Stock",exposure:"Technology"},
  {id:"US:AAPL",symbol:"AAPL",name:"Apple",market:"international",currency:"USD",type:"Stock",exposure:"Technology"},
];
export const instrumentLabel=(instrument:Instrument)=>instrument.symbol===instrument.name?instrument.symbol:`${instrument.symbol} — ${instrument.name}`;
export const isCustomId=(id:string|null|undefined)=>!!id&&/^CUSTOM:(NGN|USD|GBP|EUR):[A-Z0-9][A-Z0-9 .&+-]{0,23}$/.test(id);
export function customInstrumentId(currency:Currency,label:string){const name=label.trim().toUpperCase().replace(/\s+/g," "),id=`CUSTOM:${currency}:${name}`;return isCustomId(id)?id:null;}
export const isCatalogId=(id:string|null|undefined)=>INSTRUMENTS.some(i=>i.id===id);
export function instrumentFor(id:string|null|undefined):Instrument|undefined{const known=INSTRUMENTS.find(i=>i.id===id);if(known)return known;if(isCustomId(id)){const [,currency,...parts]=id!.split(":");const symbol=parts.join(":");return {id:id!,symbol,name:symbol,market:currency==="NGN"?"local":"international",currency:currency as Currency,type:"Other",exposure:"Unclassified · manual price"};}if(id&&/^US:[A-Z0-9][A-Z0-9.-]{0,14}$/.test(id)){const symbol=id.slice(3);return {id,symbol,name:symbol,market:"international",currency:"USD",type:"Other",exposure:"Unclassified US security"};}if(id&&/^NGX:[A-Z0-9][A-Z0-9.-]{0,19}$/.test(id)){const symbol=id.slice(4);return {id,symbol,name:symbol,market:"local",currency:"NGN",type:"Stock",exposure:"Unclassified NGX security"};}return undefined;}
export function searchCatalog(query:string){const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);return INSTRUMENTS.filter(i=>words.every(w=>`${i.symbol} ${i.name} ${i.market==="local"?"Nigeria NGX":"International US"} ${i.type}`.toLowerCase().split(/[^a-z0-9.-]+/).some(token=>token.startsWith(w)))).sort((a,b)=>Number(b.symbol.toLowerCase()===query.trim().toLowerCase())-Number(a.symbol.toLowerCase()===query.trim().toLowerCase()));}
export const DIVIDEND_YIELDS_BPS=[0,50,100,150,200,300,400,500,600,800,1000,1200,1500];
export const annualDividend=(holding:Pick<Holding,"amountMinor"|"dividendYieldBps"|"unitsMicros"|"annualDividendPerUnitMinor"|"dividendSource">)=>holding.dividendSource==="sample"?null:holding.unitsMicros!=null?(holding.annualDividendPerUnitMinor==null?null:valueForUnits(holding.unitsMicros,holding.annualDividendPerUnitMinor)):holding.dividendYieldBps==null?null:Math.round(holding.amountMinor*holding.dividendYieldBps/10000);

export type InvestmentPosition={holding:Holding;instrument:Instrument|undefined;market:Market;exposure:string;valueNaira:number;annualDividendMinor:number|null;annualDividendNaira:number|null};
export function investmentSummary(data:DashboardData){
  const positions:InvestmentPosition[]=data.holdings.filter(h=>h.category==="Investments").map(h=>{
    const instrument=instrumentFor(h.instrumentId),dividend=instrument?annualDividend(h):null;
    return {holding:h,instrument,market:instrument?.market??(h.currency==="NGN"?"local":"international"),exposure:h.product?PRODUCT_LABELS[h.product.type]:instrument?.exposure??"Unclassified investment",valueNaira:convertToNaira(h.amountMinor,h.currency,data.settings),annualDividendMinor:dividend,annualDividendNaira:dividend==null?null:convertToNaira(dividend,h.currency,data.settings)};
  });
  const summarizeMarket=(market:Market)=>{
    const rows=positions.filter(p=>p.market===market).sort((a,b)=>b.valueNaira-a.valueNaira);
    const value=rows.reduce((sum,p)=>sum+p.valueNaira,0),dividends=rows.reduce((sum,p)=>sum+(p.annualDividendNaira??0),0);
    const exposure=Object.entries(rows.reduce<Record<string,number>>((groups,p)=>{groups[p.exposure]=(groups[p.exposure]??0)+p.valueNaira;return groups;},{})).map(([label,n])=>({label,value:n,share:value>0?n/value*100:0})).filter(group=>group.value>0).sort((a,b)=>b.value-a.value);
    const instruments=Object.entries(rows.reduce<Record<string,number>>((groups,p)=>{const key=p.instrument?.id??(p.holding.product?`product:${p.holding.id}`:"unclassified");groups[key]=(groups[key]??0)+p.valueNaira;return groups;},{}));
    const largestShare=value>0&&instruments.length?Math.max(...instruments.map(([,v])=>v))/value*100:0;
    return {market,rows,value,dividends,exposure,largestShare,uniqueInstruments:new Set(rows.flatMap(p=>p.instrument?[p.instrument.id]:p.holding.product?[p.holding.id]:[])).size,unclassified:rows.filter(p=>!p.instrument&&!p.holding.product).length,forecastCount:rows.filter(p=>p.annualDividendMinor!==null).length};
  };
  const local=summarizeMarket("local"),international=summarizeMarket("international"),value=local.value+international.value,dividends=local.dividends+international.dividends;
  const localShare=value?Math.round(local.value/value*100):0;
  return {local,international,value,dividends,forecastCount:local.forecastCount+international.forecastCount,positionCount:positions.length,localShare,internationalShare:value?100-localShare:0};
}
export function investmentGoalValue(nairaMinor:number,market:Market,settings:Settings):number|null{
  return market==="local"?nairaMinor:settings.usdRate?Math.round(nairaMinor*100/settings.usdRate):nairaMinor===0?0:null;
}
