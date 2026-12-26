import { z } from "zod";

export const CURRENCIES = ["NGN", "USD", "GBP", "EUR"] as const;
export const CATEGORIES = ["Investments", "Savings", "Emergency fund", "Cash", "Other assets", "Debt"] as const;
export const CURRENCY_LABELS = { NGN: "NGN · Nigerian naira", USD: "USD · US dollar", GBP: "GBP · British pound", EUR: "EUR · Euro" };
export const INCOME_CATEGORIES = ["Salary", "Business", "Freelance", "Investment income", "Gift", "Interest", "Bonus", "Rent received", "Refund", "Pension", "Commission", "Side hustle", "Other income"] as const;
export const EXPENSE_CATEGORIES = ["Food", "Groceries", "Dining out", "Transport", "Fuel", "Vehicle maintenance", "Housing", "Rent", "Utilities", "Electricity", "Airtime and data", "Water", "Shopping", "Clothing", "Health", "Medication", "Education", "Giving", "Tithe and offerings", "Subscriptions", "Insurance", "Taxes", "Bank fees", "Debt interest", "Debt repayment", "Family support", "Personal care", "Entertainment", "Travel", "Children", "Business expenses", "Other expense"] as const;
export type Currency = typeof CURRENCIES[number];
export type Category = typeof CATEGORIES[number];
export type DisplayCurrency = "NGN" | "USD";
export const DIVIDEND_FREQUENCIES=["monthly","quarterly","semiannual","annual"] as const;
export type DividendFrequency=typeof DIVIDEND_FREQUENCIES[number];
export const PRODUCT_TYPES=["mutual-fund","money-market","bond","treasury-bill","locked-savings","investment-property","personal-property","pension","private-business","commodities","digital-assets","other-investment","other-property"] as const;
export type ProductType=typeof PRODUCT_TYPES[number];
export type ProductDetails={type:ProductType;principalMinor:number;annualRateBps:number|null;startDate:string|null;maturityDate:string|null;faceValueMinor:number|null;frequency:DividendFrequency|null};
export type Holding = {id:string; name:string; category:Category; currency:Currency; amountMinor:number; instrumentId:string|null; dividendYieldBps:number|null; unitsMicros?:number|null;averageCostMinor?:number|null;costBasisMinor?:number|null;lastBalanceCorrectionAt?:string;marketPriceMinor?:number|null;annualDividendPerUnitMinor?:number|null;dividendFrequency?:DividendFrequency|null;dividendSource?:"sample"|"finnhub"|"kobo"|null;dividendAsOf?:string|null;quoteSource?:"sample"|"finnhub"|"kobo"|"manual"|null;quoteAsOf?:string|null;product?:ProductDetails|null;note:string; updatedAt:string};
export type Transaction = {id:string; name:string; type:"income"|"expense"; category:string; currency:Currency; amountMinor:number; date:string; rateMinor:number; accountId?:string|null; balanceDetached?:boolean; dividendEventKey?:string; importKey?:string; note:string; updatedAt:string};
export const GOAL_SETTINGS = {
  savings: "savingsGoal", emergency: "emergencyGoal", yearly: "yearlyGoal",
  localInvest: "localInvestmentGoal", localDividend: "localDividendGoal",
  intlInvest: "internationalInvestmentGoal", intlDividend: "internationalDividendGoal",
} as const;
export type GoalKey=keyof typeof GOAL_SETTINGS;
export type GoalDates=Partial<Record<GoalKey,string|null>>;
export type Settings = {displayCurrency:DisplayCurrency; usdRate:number; gbpRate:number; eurRate:number; savingsGoal:number; emergencyGoal:number; yearlyGoal:number; localInvestmentGoal:number; internationalInvestmentGoal:number; localDividendGoal:number; internationalDividendGoal:number; ratesUpdatedAt:string|null;rateSource?:"frankfurter"|"manual";preferredName?:string;goalDates?:GoalDates;monthlyGoalBudgetMinor?:number|null};
export type WealthSnapshot = {date:string;capturedAt:string;assetsNaira:number;debtNaira:number;usdRate:number;savingsNaira?:number};
export type InvestmentTrade={id:string;holdingId:string;instrumentId:string;currency:Currency;side:"buy"|"sell"|"reinvest";date:string;unitsMicros:number;priceMinor:number;feesMinor:number;grossMinor:number;realizedMinor:number|null;createdAt:string;priorUnits:number;priorCostMinor:number;createdHolding:boolean;accountId?:string|null;accountDeltaMinor?:number;rateMinor?:number};
export type MoneyMovement={id:string;fromId:string;toId:string;fromName:string;toName:string;fromCurrency:Currency;toCurrency:Currency;fromCategory?:Category;toCategory?:Category;fromRateMinor?:number;toRateMinor?:number;fromMinor:number;toMinor:number;date:string;kind:"transfer"|"repayment";createdAt:string};
export type MonthlyBudget={month:string;plannedIncome:number|null;spendingLimit:number|null;categories:{category:string;limit:number}[]};
export type DashboardData = {budgets?:MonthlyBudget[];settings:Settings; holdings:Holding[]; transactions:Transaction[]; wealthHistory?:WealthSnapshot[];investmentTrades?:InvestmentTrade[];moneyMovements?:MoneyMovement[]};
export const DEFAULT_SETTINGS: Settings = {displayCurrency:"NGN", usdRate:0, gbpRate:0, eurRate:0, savingsGoal:0, emergencyGoal:0, yearlyGoal:0, localInvestmentGoal:0,internationalInvestmentGoal:0,localDividendGoal:0,internationalDividendGoal:0,ratesUpdatedAt:null};
export const ASSET_COLORS: Record<Category,string> = {Investments:"#246c49",Savings:"#8ab266","Emergency fund":"#dda94b",Cash:"#6c90af","Other assets":"#a48acb",Debt:"#c67e58"};
export const MAX_MINOR = 100_000_000_000; // Up to 1 billion units per NGN record.
const MAX_FOREIGN_MINOR = 100_000_000; // Up to 1 million units per foreign record.
export const MAX_UNITS_MICROS=1_000_000_000_000; // 1 million whole shares, or fractional units.
export const MAX_UNIT_PRICE_MINOR=100_000_000;
const name = z.string().trim().min(1).max(70);
const note = z.string().trim().max(300);
const uuid = z.string().uuid();
const currency = z.enum(CURRENCIES);
const amountMinor = z.number().int().min(0).max(MAX_MINOR);
const rate = z.number().int().min(0).max(1_000_000); // rates in kobo per foreign currency unit
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const d = new Date(`${value}T00:00:00Z`); return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value && value >= "1900-01-01" && value <= "2100-12-31";
}, "Enter a valid date");
const holdingSchema = z.object({kind:z.literal("holding.save"),id:uuid.optional(),name,category:z.enum(CATEGORIES),currency,amountMinor,note,instrumentId:z.string().max(40).nullable().optional(),dividendYieldBps:z.number().int().min(0).max(2000).nullable().optional()}).strict();
const transactionSchema = z.object({kind:z.literal("transaction.save"),id:uuid.optional(),name,type:z.enum(["income","expense"]),category:z.string().max(30),currency,amountMinor:amountMinor.min(1),date,rateMinor:rate.min(1),accountId:uuid.nullable().optional(),autoCash:z.boolean().optional(),dividendEventKey:z.string().regex(/^NGX:[A-Z0-9][A-Z0-9.-]{0,19}:\d{4}-\d{2}-\d{2}:\d+$/).max(80).optional(),note}).strict();
export const actionSchema = z.discriminatedUnion("kind", [
  holdingSchema, transactionSchema,
  z.object({kind:z.literal("activity.import"),rows:z.array(z.object({date,type:z.enum(["income","expense"]),amountMinor:amountMinor.min(1),category:z.string().max(30),importKey:z.string().regex(/^[a-f0-9]{64}$/)}).strict()).min(1).max(50)}).strict(),
  z.object({kind:z.literal("budget.save"),month:z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),plannedIncome:amountMinor.nullable(),spendingLimit:amountMinor.nullable(),categories:z.array(z.object({category:z.enum(EXPENSE_CATEGORIES),limit:amountMinor.min(1)}).strict()).max(EXPENSE_CATEGORIES.length)}).strict(),
  z.object({kind:z.literal("investment.save"),id:uuid.optional(),instrumentId:z.string().max(40),unitsMicros:z.number().int().min(1).max(2_000_000_000),averageCostMinor:amountMinor.max(100000000).min(1),annualDividendPerUnitMinor:amountMinor.max(100000000).nullable(),dividendFrequency:z.enum(DIVIDEND_FREQUENCIES).nullable(),note}).strict(),
  z.object({kind:z.literal("investment.autoSave"),id:uuid.optional(),instrumentId:z.string().max(40),unitsMicros:z.number().int().min(1).max(MAX_UNITS_MICROS),averageCostMinor:amountMinor.max(MAX_UNIT_PRICE_MINOR).min(1),manualPriceMinor:amountMinor.max(MAX_UNIT_PRICE_MINOR).min(1).nullable(),note}).strict(),
  z.object({kind:z.literal("investment.trade"),instrumentId:z.string().max(40),side:z.enum(["buy","sell","reinvest"]),date,unitsMicros:z.number().int().min(1).max(MAX_UNITS_MICROS),priceMinor:amountMinor.min(1).max(MAX_UNIT_PRICE_MINOR),feesMinor:amountMinor,currentPriceMinor:amountMinor.min(1).max(MAX_UNIT_PRICE_MINOR).nullable(),accountId:uuid.nullable().optional(),autoCash:z.boolean().optional(),accountAmountMinor:amountMinor.min(1).nullable().optional(),note}).strict(),
  z.object({kind:z.literal("investment.trade.undo"),id:uuid}).strict(),
  z.object({kind:z.literal("money.transfer"),fromId:uuid,toId:uuid,fromMinor:amountMinor.min(1),toMinor:amountMinor.min(1),date,mode:z.enum(["transfer","repayment"])}).strict(),
  z.object({kind:z.literal("money.allocate"),currency,amountMinor:amountMinor.min(1),date,direction:z.enum(["save","withdraw"])}).strict(),
  z.object({kind:z.literal("cash.reconcile"),currency}).strict(),
  z.object({kind:z.literal("money.transfer.undo"),id:uuid}).strict(),
  z.object({kind:z.literal("product.save"),id:uuid.optional(),name,currency,amountMinor,product:z.object({type:z.enum(PRODUCT_TYPES),principalMinor:amountMinor.min(1),annualRateBps:z.number().int().min(0).max(100000).nullable(),startDate:date.nullable(),maturityDate:date.nullable(),faceValueMinor:amountMinor.min(1).nullable(),frequency:z.enum(DIVIDEND_FREQUENCIES).nullable()}).strict(),note}).strict(),
  z.object({kind:z.literal("quotes.refresh")}).strict(),
  z.object({kind:z.literal("wealth.snapshot")}).strict(),
  z.object({kind:z.literal("wealth.checkin")}).strict(),
  z.object({kind:z.literal("beta.reset"),confirmation:z.literal("RESET")}).strict(),
  z.object({kind:z.literal("holding.delete"),id:uuid,detachLinked:z.boolean().optional()}).strict(),
  z.object({kind:z.literal("transaction.delete"),id:uuid}).strict(),
  z.object({kind:z.literal("goalBudget.save"),monthlyMinor:amountMinor.nullable()}).strict(),
  z.object({kind:z.literal("goal.update"),key:z.enum(["savings","emergency","yearly","localInvest","localDividend","intlInvest","intlDividend"]),target:amountMinor,deadline:date.nullable()}).strict(),
  z.object({kind:z.literal("goals.save"),savingsGoal:amountMinor,emergencyGoal:amountMinor,yearlyGoal:amountMinor,localInvestmentGoal:amountMinor.optional(),internationalInvestmentGoal:amountMinor.max(MAX_FOREIGN_MINOR).optional(),localDividendGoal:amountMinor.optional(),internationalDividendGoal:amountMinor.max(MAX_FOREIGN_MINOR).optional(),goalDates:z.object({savings:date.nullable().optional(),emergency:date.nullable().optional(),yearly:date.nullable().optional(),localInvest:date.nullable().optional(),localDividend:date.nullable().optional(),intlInvest:date.nullable().optional(),intlDividend:date.nullable().optional()}).strict().optional()}).strict(),
  z.object({kind:z.literal("profile.save"),preferredName:z.string().trim().min(1).max(50)}).strict(),
  z.object({kind:z.literal("investmentGoals.save"),localInvestmentGoal:amountMinor,internationalInvestmentGoal:amountMinor.max(MAX_FOREIGN_MINOR),localDividendGoal:amountMinor,internationalDividendGoal:amountMinor.max(MAX_FOREIGN_MINOR)}).strict(),
  z.object({kind:z.literal("settings.save"),displayCurrency:z.enum(["NGN","USD"]),usdRate:rate,gbpRate:rate,eurRate:rate}).strict(),
]).superRefine((action,ctx) => {
  if(action.kind==="activity.import")for(const r of action.rows){const valid:readonly string[]=r.type==="income"?INCOME_CATEGORIES:EXPENSE_CATEGORIES;if(!valid.includes(r.category)||r.category==="Debt repayment")ctx.addIssue({code:"custom",message:"Choose a valid income or expense category.",path:["rows"]});}
  if (action.kind === "goal.update" && (action.key === "intlInvest" || action.key === "intlDividend") && action.target > MAX_FOREIGN_MINOR) ctx.addIssue({code:"custom",message:"Foreign currency amounts must be no more than 1,000,000.",path:["target"]});
  if ((action.kind === "holding.save" || action.kind === "transaction.save") && action.currency !== "NGN" && action.amountMinor > MAX_FOREIGN_MINOR) ctx.addIssue({code:"custom",message:"Foreign currency amounts must be no more than 1,000,000.",path:["amountMinor"]});
  if(action.kind==="holding.save"&&(action.category!=="Investments"||!action.instrumentId)&& (action.instrumentId!=null||action.dividendYieldBps!=null))ctx.addIssue({code:"custom",message:"Choose a specific investment before recording a dividend assumption.",path:["instrumentId"]});
  if(action.kind==="investment.save"&&action.dividendFrequency!==null&&!(action.annualDividendPerUnitMinor&&action.annualDividendPerUnitMinor>0))ctx.addIssue({code:"custom",message:"Set a positive annual dividend assumption before choosing a payment frequency.",path:["dividendFrequency"]});
  if(action.kind==="product.save"){
    const p=action.product,term=["bond","treasury-bill","locked-savings"].includes(p.type),face=p.type==="bond"||p.type==="treasury-bill",rateNeeded=p.type==="bond"||p.type==="locked-savings";
    const issue=(message:string)=>ctx.addIssue({code:"custom",message,path:["product"]});
    if(action.currency!=="NGN"&&Math.max(action.amountMinor,p.principalMinor,p.faceValueMinor??0)>MAX_FOREIGN_MINOR)issue("Foreign-currency balances must be no more than 1,000,000.");
    if(term&&(!p.startDate||!p.maturityDate||p.startDate>=p.maturityDate))issue("Enter a maturity date after the start date.");
    if(!term&&(p.startDate!==null||p.maturityDate!==null))issue("Only term products accept maturity dates.");
    if(face!== (p.faceValueMinor!==null))issue("Enter face value for bonds and Treasury bills only.");
    if(p.type==="treasury-bill"&&p.faceValueMinor!==null&&p.faceValueMinor<p.principalMinor)issue("Treasury bill face value must be at least the purchase amount.");
    if(rateNeeded&&p.annualRateBps===null)issue("Enter the annual interest or coupon rate.");
    if(!["bond","locked-savings","money-market"].includes(p.type)&&p.annualRateBps!==null)issue("This product uses its current value and purchase or redemption amount rather than an assumed interest rate.");
    if((p.type==="bond")!==(p.frequency!==null))issue("Choose a coupon payment frequency for bonds only.");
  }
  if (action.kind === "transaction.save") {
    const valid:string[] = action.type === "income" ? [...INCOME_CATEGORIES] : [...EXPENSE_CATEGORIES];
    if(action.dividendEventKey&&(action.type!=="income"||action.category!=="Investment income"||action.currency!=="NGN"))ctx.addIssue({code:"custom",message:"Invalid dividend confirmation.",path:["dividendEventKey"]});
    if (!valid.includes(action.category)) ctx.addIssue({code:"custom",message:"Choose a valid transaction category.",path:["category"]});
    if(action.currency==="NGN" && action.rateMinor!==100) ctx.addIssue({code:"custom",message:"Naira transactions use the naira amount directly.",path:["rateMinor"]});
  }
  if (action.kind === "settings.save" && action.displayCurrency === "USD" && action.usdRate === 0) ctx.addIssue({code:"custom",message:"Set a USD conversion rate before selecting USD.",path:["usdRate"]});
});
export type DashboardAction = z.infer<typeof actionSchema>;

export function rateFor(settings:Settings, currency:Currency) {
  return currency === "NGN" ? 100 : currency === "USD" ? settings.usdRate : currency === "GBP" ? settings.gbpRate : settings.eurRate;
}
export function convertToNaira(amountMinor:number, currency:Currency, settings:Settings) {
  const rate = rateFor(settings,currency);
  return rate ? Math.round(amountMinor * rate / 100) : 0;
}
export function valueForUnits(unitsMicros:number,priceMinor:number){if(!Number.isSafeInteger(unitsMicros)||!Number.isSafeInteger(priceMinor)||unitsMicros<0||priceMinor<0)throw new Error("Invalid investment quantity or price.");const value=Number((BigInt(unitsMicros)*BigInt(priceMinor)+BigInt(500000))/BigInt(1000000));if(!Number.isSafeInteger(value))throw new Error("Investment value is too large.");return value;}
export function transactionNaira(transaction:Transaction){return Math.round(transaction.amountMinor*transaction.rateMinor/100);}
export function displayValue(nairaMinor:number, settings:Settings) {
  return settings.displayCurrency === "USD" && settings.usdRate ? Math.round(nairaMinor * 100 / settings.usdRate) : nairaMinor;
}
export function money(minor:number, currency:Currency="NGN", decimals?:boolean) {
  const prefix = {NGN:"₦",USD:"$",GBP:"£",EUR:"€"}[currency];
  return (minor<0?"−":"") + prefix + new Intl.NumberFormat("en-NG",{maximumFractionDigits:decimals || currency!=="NGN"?2:0,minimumFractionDigits:currency!=="NGN"?2:0}).format(Math.abs(minor)/100);
}
export function amountInput(minor:number) { return minor ? (minor/100).toFixed(2).replace(/\.00$/,"") : ""; }
export function parseAmount(input:string, allowZero=false) {
  input=input.replaceAll(",","");
  if (allowZero && input.trim()==="") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(input.trim())) throw new Error("Enter a valid amount with up to two decimal places.");
  const [whole,fraction=""] = input.trim().split(".");
  const minor=Number(whole)*100+Number((fraction+"00").slice(0,2));
  if (!Number.isSafeInteger(minor) || minor > MAX_MINOR || minor < (allowZero?0:1)) throw new Error("Enter an amount within the allowed range.");
  return minor;
}
export function parseUnits(input:string){const v=input.replaceAll(",","").trim();if(!/^\d+(\.\d{1,6})?$/.test(v))throw new Error("Enter units (up to six decimal places).");const [whole,fraction=""]=v.split(".");const n=Number(whole)*1_000_000+Number((fraction+"000000").slice(0,6));if(!Number.isSafeInteger(n)||n<1||n>MAX_UNITS_MICROS)throw new Error("Enter between 0.000001 and 1,000,000 units.");return n;}
export function summarize(data:DashboardData) {
  const byCategory = Object.fromEntries(CATEGORIES.map(category=>[category,0])) as Record<Category,number>;
  for (const holding of data.holdings) byCategory[holding.category]+=convertToNaira(holding.amountMinor,holding.currency,data.settings);
  const assets=CATEGORIES.filter(c=>c!=="Debt").reduce((total,c)=>total+byCategory[c],0);
  const debt=byCategory.Debt;
  const allocation=CATEGORIES.filter(c=>c!=="Debt").map(category=>({category,value:byCategory[category],share:assets?byCategory[category]/assets*100:0,displayShare:0,color:ASSET_COLORS[category]}));
  for (const a of allocation) a.displayShare=Math.floor(a.share);
  if(assets>0){ const sorted=[...allocation].sort((a,b)=>(b.share-b.displayShare)-(a.share-a.displayShare));const missing=100-allocation.reduce((n,a)=>n+a.displayShare,0);for(let i=0;i<missing;i++)sorted[i%sorted.length].displayShare++; }
  return {assets,debt,netWorth:assets-debt,byCategory,allocation};
}
export function monthSummary(data:DashboardData, month:string) {
  let income=0,expense=0;
  const categories:Record<string,number>={};
  for (const t of data.transactions.filter(t=>t.date.slice(0,7)===month)) {
    const value=transactionNaira(t);
    if(t.type==="income") income+=value;else{expense+=value;categories[t.category]=(categories[t.category]??0)+value;}
  }
  return {income,expense,net:income-expense,categories:Object.entries(categories).sort((a,b)=>b[1]-a[1])};
}
export function progress(current:number,target:number) {
  return {target,current,percent:target>0?Math.max(0,Math.round(100*current/target)):0,width:target>0?Math.max(0,Math.min(100,100*current/target)):0,remaining:Math.max(0,target-current),reached:target>0&&current>=target};
}
export function todayInLagos() { const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());return ["year","month","day"].map(key=>parts.find(p=>p.type===key)?.value).join("-"); }
export function csvCell(value:unknown){let result=String(value??"");if(/^\s*[=+\-@]|^[\t\r]/.test(result))result="'"+result;return `"${result.replaceAll('"','""')}"`;}
