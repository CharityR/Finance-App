import {actionSchema,todayInLagos,type Category,type Currency,type DashboardAction} from "./finance";
import {DIVIDEND_YIELDS_BPS,INSTRUMENTS,instrumentLabel} from "./investments";
import {DIVIDEND_LOCAL,DIVIDEND_INTERNATIONAL} from "./experience";
import {instrumentFor,isCatalogId,isCustomId} from "./investments";
import {quantityChoices,purchasePriceChoices,dividendPerUnitChoices} from "./quotes";

// Sample-only workspace: numeric investment inputs can be freely entered as
// fictional test values; other record types retain the preset templates.
export const TEST_NOTE="Fictional test record";
export const HOLDING_FIXTURES: {name:string;category:Category;currency:Currency;instrumentId?:string}[]=[
  {name:"Example savings account",category:"Savings",currency:"NGN"},
  {name:"Example Nigerian stock portfolio",category:"Investments",currency:"NGN"},
  {name:"Example US index fund",category:"Investments",currency:"USD"},
  {name:"Example UK investment",category:"Investments",currency:"GBP"},
  {name:"Example euro investment",category:"Investments",currency:"EUR"},
  {name:"Example emergency savings",category:"Emergency fund",currency:"NGN"},
  {name:"Example cash balance",category:"Cash",currency:"NGN"},
  {name:"Example property",category:"Other assets",currency:"NGN"},
  {name:"Example personal loan",category:"Debt",currency:"NGN"},
  ...INSTRUMENTS.map(i=>({name:instrumentLabel(i),category:"Investments" as const,currency:i.currency,instrumentId:i.id})),
];
export const ACTIVITY_FIXTURES:{name:string;category:string;type:"income"|"expense";currency:Currency}[]=[
  {name:"Example salary",category:"Salary",type:"income",currency:"NGN"},
  {name:"Example freelance income",category:"Freelance",type:"income",currency:"USD"},
  {name:"Example groceries",category:"Food",type:"expense",currency:"NGN"},
  {name:"Example commute",category:"Transport",type:"expense",currency:"NGN"},
  {name:"Example rent",category:"Housing",type:"expense",currency:"NGN"},
  {name:"Example subscription",category:"Subscriptions",type:"expense",currency:"USD"},
  {name:"Example gift",category:"Giving",type:"expense",currency:"NGN"},
  {name:DIVIDEND_LOCAL,category:"Investment income",type:"income",currency:"NGN"},
  {name:DIVIDEND_INTERNATIONAL,category:"Investment income",type:"income",currency:"USD"},
];
export const holdingAmounts=(currency:Currency)=>currency==="NGN"?[0,1000000,5000000,10000000,25000000,50000000,100000000]:[0,5000,10000,25000,50000,100000];
export const activityAmounts=(currency:Currency)=>currency==="NGN"?[100000,500000,1000000,2500000,5000000,10000000,25000000,50000000]:[500,1000,2500,5000,10000,25000,50000];
export const GOAL_AMOUNTS=[0,10000000,25000000,50000000,100000000,200000000,300000000,500000000];
export const LOCAL_INVESTMENT_GOALS=GOAL_AMOUNTS;
export const INTERNATIONAL_INVESTMENT_GOALS=[0,50000,100000,250000,500000,1000000,2500000,5000000];
export const LOCAL_DIVIDEND_GOALS=[0,1000000,2500000,5000000,10000000,25000000,50000000,100000000];
export const INTERNATIONAL_DIVIDEND_GOALS=[0,2500,5000,10000,25000,50000,100000,250000];
export const FIXTURE_RATES:Record<Currency,number[]>={NGN:[100],USD:[0,140000,150000,160000],GBP:[0,180000,190000,200000],EUR:[0,150000,160000,170000]};
export function fixtureDateOptions(){
  const today=todayInLagos(),[year,month]=today.split("-").map(Number);
  const result:string[]=[];
  for(let i=0;i<12;i++){const d=new Date(Date.UTC(year,month-i-1,1)).toISOString().slice(0,7);result.push(`${d}-01`,`${d}-15`);}
  return result.filter(d=>d<=today);
}
export function validatedFixtureAction(raw:unknown):DashboardAction|null{
  const parsed=actionSchema.safeParse(raw);if(!parsed.success)return null;const a=parsed.data;
  switch(a.kind){
    case "holding.save":if(["Cash","Savings","Emergency fund","Debt"].includes(a.category)&&!a.instrumentId&&a.dividendYieldBps==null&&a.note===TEST_NOTE&&/^[A-Za-z0-9][A-Za-z0-9 .&+-]{0,69}$/.test(a.name))return a;return HOLDING_FIXTURES.some(f=>f.name===a.name&&f.category===a.category&&f.currency===a.currency&&(f.instrumentId??null)===(a.instrumentId??null))&&a.note===TEST_NOTE&&(a.dividendYieldBps==null||DIVIDEND_YIELDS_BPS.includes(a.dividendYieldBps))?a:null;
    case "investment.save":return null;
    case "investment.autoSave":return instrumentFor(a.instrumentId)&&a.note===TEST_NOTE?a:null;
    case "investment.trade":return instrumentFor(a.instrumentId)&&a.note===TEST_NOTE&&a.date<=todayInLagos()?a:null;
    case "investment.trade.undo":case "money.transfer.undo":return a;
    case "money.transfer":case "money.allocate":return a.date<=todayInLagos()?a:null;
    case "cash.reconcile":return a;
    case "product.save":return a.note===TEST_NOTE&&/^[A-Za-z0-9][A-Za-z0-9 .&+-]{0,69}$/.test(a.name)?a:null;
    case "quotes.refresh":return a;
    case "wealth.snapshot":return a;
    case "wealth.checkin":return a;
    case "beta.reset":return a;
    case "activity.import":return a.rows.every(r=>r.date<=todayInLagos())?a:null;
    case "transaction.save":return a.rateMinor>0&&/^[A-Za-z0-9][A-Za-z0-9 .&+-]{0,69}$/.test(a.name)&&a.date<=todayInLagos()&&a.note===TEST_NOTE?a:null;
    case "settings.save":case "budget.save":return a;
    case "goalBudget.save":case "goal.update":case "goals.save":case "profile.save":return a;
    case "investmentGoals.save":return a;
    case "holding.delete":case "transaction.delete":return a;
  }
}
