import {convertToNaira,todayInLagos,type DashboardData,type ProductDetails,type ProductType,type Holding} from "./finance";

export const PRODUCT_LABELS:Record<ProductType,string>={"mutual-fund":"Mutual fund","money-market":"Money market fund",bond:"Bond","treasury-bill":"Treasury bill","locked-savings":"Locked savings","investment-property":"Investment property","personal-property":"Home or personal property","pension":"Pension or retirement account","private-business":"Business or private equity","commodities":"Gold or other commodities","digital-assets":"Digital assets","other-investment":"Other investment","other-property":"Other personal asset"};
export const PRODUCT_DESCRIPTIONS:Record<ProductType,string>={"mutual-fund":"A pooled investment that may rise or fall in value.","money-market":"A fund investing in short-term debt; yield may change.",bond:"A debt investment that may pay a regular coupon.","treasury-bill":"A short-term security bought at a discount.","locked-savings":"Savings you cannot freely withdraw until a chosen date.","investment-property":"Land, rental property or real estate held for investment.","personal-property":"A home, vehicle or other property held for personal use.","pension":"Vested retirement savings or pension account balance.","private-business":"Your ownership stake in a private company or business.","commodities":"Physical gold, precious metals or other commodities.","digital-assets":"Crypto or other digital assets held for investment.","other-investment":"Any other asset you hold to grow wealth.","other-property":"Other valuable belongings held for personal use."};
export const PRODUCT_CATEGORY=(type:ProductType)=>type==="locked-savings"?"Savings" as const:type==="personal-property"||type==="other-property"?"Other assets" as const:"Investments" as const;
export const frequencyPayments={monthly:12,quarterly:4,semiannual:2,annual:1};
export function termDays(start:string|null,end:string|null){if(!start||!end)return null;const n=Math.round((Date.parse(end)-Date.parse(start))/86400000);return Number.isFinite(n)&&n>0?n:null;}
// Current balance comes from a statement. Returns are shown separately and never
// automatically added to current net worth. All projections are gross examples.
export function productMetrics(p:ProductDetails,currentMinor:number){
 const days=termDays(p.startDate,p.maturityDate),rate=p.annualRateBps===null?null:p.annualRateBps/10000;
 const termReturn=p.type==="treasury-bill"&&p.faceValueMinor!==null?p.faceValueMinor-p.principalMinor:p.type==="locked-savings"&&rate!==null&&days!==null?Math.round(p.principalMinor*rate*days/365):null;
 const annualIncome=p.type==="bond"&&p.faceValueMinor!==null&&rate!==null?Math.round(p.faceValueMinor*rate):p.type==="money-market"&&rate!==null?Math.round(currentMinor*rate):null;
 const payment=p.type==="bond"&&annualIncome!==null&&p.frequency?Math.round(annualIncome/frequencyPayments[p.frequency]):null;
 const holdingReturn=termReturn!==null?termReturn/p.principalMinor*100:null;
 const simpleAnnualYield=p.type==="treasury-bill"&&holdingReturn!==null&&days?holdingReturn*365/days:null;
 return {days,termReturn,annualIncome,payment,holdingReturn,simpleAnnualYield,maturityValue:p.type==="treasury-bill"?p.faceValueMinor:p.type==="locked-savings"&&termReturn!==null?p.principalMinor+termReturn:null,valueChange:currentMinor-p.principalMinor};
}
export function lockedSavings(data:DashboardData){const rows=data.holdings.filter(h=>h.product?.type==="locked-savings"),amount=rows.reduce((n,h)=>n+convertToNaira(h.amountMinor,h.currency,data.settings),0);return {rows,amount};}
export function productMaturities(data:DashboardData,today=todayInLagos()){return data.holdings.filter(h=>!!h.product?.maturityDate&&h.product.maturityDate>=today).sort((a,b)=>a.product!.maturityDate!.localeCompare(b.product!.maturityDate!));}
export function productLabel(h:Holding){return h.product?PRODUCT_LABELS[h.product.type]:null;}
