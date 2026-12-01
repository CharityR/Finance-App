"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {convertToNaira,csvCell,todayInLagos,transactionNaira,money,type DashboardData,type DisplayCurrency} from "../lib/finance";
import {annualDividend,instrumentFor} from "../lib/investments";
import {positionPerformance,unitsLabel} from "../lib/quotes";
import {readScreenHash,type AssetCategory,type BalanceScope,type InvestView,type MoneyView,type Page} from "../lib/experience";
import {Brand,Button,Icon} from "./ui";
import {ActionChoice} from "./screen-ui";
import {GoalsForm,HoldingForm,InvestmentGoalsForm,SettingsForm,TransactionForm,type Modal,type Send} from "./forms";
import HomeView from "./home-view";
import {TradeForm} from "./trade-history";
import MoneyScreen from "./money-view";
import InvestScreen from "./invest-view";
import GoalsScreen from "./goals-view";
import {BetaGuide,PrivacyNotice,FeedbackForm,ResetBeta} from "./beta";
import {logout} from "./auth-actions";

const navItems:{id:Page;name:string;icon:string}[]=[{id:"home",name:"Home",icon:"house"},{id:"money",name:"Money",icon:"wallet"},{id:"goals",name:"Goals",icon:"target"}];
type Theme="light"|"dark"|"system";

export default function Dashboard({initialData,displayName:initialName,signOutPath,marketDataEnabled=false}:{initialData:DashboardData;displayName:string;signOutPath:string;marketDataEnabled?:boolean}){
  const [data,setData]=useState(initialData),[modal,setModal]=useState<Modal|null>(null),[pending,setPending]=useState(false),[error,setError]=useState(""),[toast,setToast]=useState(""),[hidden,setHidden]=useState(false),[page,setPage]=useState<Page>("home"),[moneyView,setMoneyView]=useState<MoneyView>("balances"),[investView,setInvestView]=useState<InvestView>("portfolio"),[scope,setScope]=useState<BalanceScope>("everything"),[category,setCategory]=useState<AssetCategory>("all");
  const [modalHistory,setModalHistory]=useState<Modal[]>([]),[stepBack,setStepBack]=useState<(()=>void)|null>(null);
  const registerStepBack=useCallback((action:(()=>void)|null)=>setStepBack(()=>action),[]);
  const busyRef=useRef(false),dialogRef=useRef<HTMLDialogElement>(null),toastRef=useRef<ReturnType<typeof setTimeout>|null>(null),s=data.settings;
  const displayName=s.preferredName||initialName;
  const [preferredName,setPreferredName]=useState(s.preferredName??"");
  const [theme,setTheme]=useState<Theme>("system");
  useEffect(()=>{try{if(!localStorage.getItem("kovault-beta-guide-v1"))setModal({kind:"beta-guide"});}catch{}},[]);
  useEffect(()=>{
    if(!initialData.holdings.length||initialData.wealthHistory?.at(-1)?.date===todayInLagos())return;
    let active=true;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      if(busyRef.current)return;
      busyRef.current=true;setPending(true);
      try{
        const response=await fetch("/api/dashboard",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({kind:"wealth.checkin"}),signal:controller.signal});
        if(response.ok&&active){const result=await response.json() as DashboardData;setData(previous=>previous===initialData?result:previous);}
      }catch{}finally{busyRef.current=false;if(active)setPending(false);}
    },300);
    return()=>{active=false;clearTimeout(timer);controller.abort();};
  },[initialData]);
  useEffect(()=>{try{const stored=localStorage.getItem("kovault-appearance");if(stored==="light"||stored==="dark"||stored==="system")setTheme(stored);}catch{}},[]);
  useEffect(()=>{const media=window.matchMedia("(prefers-color-scheme: dark)");const apply=()=>{document.documentElement.dataset.theme=theme==="system"?(media.matches?"dark":"light"):theme;};apply();media.addEventListener("change",apply);return()=>media.removeEventListener("change",apply)},[theme]);
  const changeTheme=(value:Theme)=>{setTheme(value);try{localStorage.setItem("kovault-appearance",value)}catch{}};
  const announce=(message:string)=>{setToast(message);if(toastRef.current)clearTimeout(toastRef.current);toastRef.current=setTimeout(()=>setToast(""),3400);};
  const open=(next:Modal)=>{if(next.kind==="profile")setPreferredName(s.preferredName??"");setError("");setStepBack(null);if(modal)setModalHistory(h=>[...h,modal]);else setModalHistory([]);setModal(next);};
  const canReturnToAdd=modal?.kind==="holding"&&!modal.item;
  const goBack=()=>{if(busyRef.current)return;setError("");if(stepBack){stepBack();return;}const previous=modalHistory.at(-1);if(previous){setStepBack(null);setModal(previous);setModalHistory(h=>h.slice(0,-1));}else if(canReturnToAdd){setStepBack(null);setModal({kind:"quick-add"});}};
  const close=()=>{if(!busyRef.current){setModal(null);setModalHistory([]);setStepBack(null);setError("");}};
  useEffect(()=>{const el=dialogRef.current;if(modal&&el&&!el.open)el.showModal();else if(!modal&&el?.open)el.close();},[modal]);
  useEffect(()=>{
    const sync=()=>{const next=readScreenHash(window.location.hash);setPage(next.page);setMoneyView(next.money);setInvestView(next.invest);};
    sync();window.addEventListener("popstate",sync);window.addEventListener("hashchange",sync);
    return()=>{window.removeEventListener("popstate",sync);window.removeEventListener("hashchange",sync);};
  },[]);
  useEffect(()=>()=>{if(toastRef.current)clearTimeout(toastRef.current)},[]);
  const send:Send=async(action,message)=>{
    if(busyRef.current)return false;busyRef.current=true;setPending(true);setError("");
    try{const response=await fetch("/api/dashboard",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(action)});const result=await response.json() as DashboardData&{error?:string};if(!response.ok)throw new Error(result.error||"Could not save right now.");setData(result);setModal(null);setModalHistory([]);setStepBack(null);announce(message);return true;}
    catch(e){const msg=e instanceof Error?e.message:"Could not save right now.";setError(msg);announce(msg);return false;}
    finally{busyRef.current=false;setPending(false);}
  };
  function navigate(next:Page,view?:MoneyView|InvestView){
    setPage(next);
    let hash=`#${next}`;
    if(next==="money"){const v=(view as MoneyView|undefined)??"balances";setMoneyView(v);hash=`#money-${v}`;}
    if(next==="invest"){const v=(view as InvestView|undefined)??"portfolio";setInvestView(v);hash=`#invest-${v}`;}
    if(window.location.hash!==hash)window.history.pushState(null,"",hash);
    window.scrollTo({top:0,behavior:"instant"});
  }
  function navigateMoney(view:MoneyView,nextScope?:BalanceScope,nextCategory?:AssetCategory){if(nextScope)setScope(nextScope);if(nextCategory)setCategory(nextCategory);navigate("money",view);}
  function changeCurrency(currency:DisplayCurrency){if(currency==="USD"&&!s.usdRate){open({kind:"settings"});return;}void send({kind:"settings.save",displayCurrency:currency,usdRate:s.usdRate,gbpRate:s.gbpRate,eurRate:s.eurRate},"Display currency updated.");}
  function exportData(){
    const rows=[['Record','Name','Category','Type','Currency','Amount','NGN value','Date','Note','Security','Market','Assumed annual yield (%)','Estimated annual dividend (original currency)','Units','Average purchase price','Market price per unit','Amount invested','Unrealized gain/loss','Gain/loss (%)','Price source','Quote date','Annual dividend per unit','Payment frequency','Dividend source','Dividend data date','Product type','Principal','Annual rate (%)','Start date','Maturity date','Face value','Coupon frequency'],...data.holdings.map(h=>{const instrument=instrumentFor(h.instrumentId),dividend=instrument?annualDividend(h):null,p=positionPerformance(h);return ['Holding',h.name,h.category,'',h.currency,h.amountMinor/100,convertToNaira(h.amountMinor,h.currency,s)/100,h.updatedAt.slice(0,10),h.note,instrument?.symbol??'',instrument?.market??'',h.dividendYieldBps==null?'':h.dividendYieldBps/100,dividend==null?'':dividend/100,h.unitsMicros==null?'':h.unitsMicros/1000000,h.averageCostMinor==null?'':h.averageCostMinor/100,h.marketPriceMinor==null?'':h.marketPriceMinor/100,p?p.invested/100:'',p?p.gain/100:'',p?.percent??'',h.quoteSource??'',h.quoteAsOf??'',h.annualDividendPerUnitMinor==null?'':h.annualDividendPerUnitMinor/100,h.dividendFrequency??'',h.dividendSource??'legacy',h.dividendAsOf??'',h.product?.type??'',h.product?h.product.principalMinor/100:'',h.product?.annualRateBps==null?'':h.product.annualRateBps/100,h.product?.startDate??'',h.product?.maturityDate??'',h.product?.faceValueMinor==null?'':h.product.faceValueMinor/100,h.product?.frequency??'']}),...data.transactions.map(t=>['Transaction',t.name,t.category,t.type,t.currency,t.amountMinor/100,transactionNaira(t)/100,t.date,t.note,...Array(23).fill('')])];
    const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(csvCell).join(',')).join('\n')],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`kovault-records-${todayInLagos()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);close();announce("Your records have been exported.");
  }
  const formProps={settings:s,send,close,pending,onError:setError};
  const modalTitle=modal?.kind==="trade"?"Record investment transaction":modal?.kind==="profile"?"Edit preferred name":modal?.kind==="beta-guide"?"Welcome to the beta":modal?.kind==="privacy"?"Privacy information":modal?.kind==="feedback"?"Share beta feedback":modal?.kind==="beta-reset"?"Clear test records":modal?.kind==="holding-group"?"Investment holdings":modal?.kind==="holding"?(modal.item?(modal.investment||modal.item.category==="Investments"?"Update investment":"Update balance"):modal.investment?"Add an investment":modal.category==="Debt"?"Add a debt":"Add a balance"):modal?.kind==="transaction"?(modal.item?"Update activity":modal.dividend?"Record a dividend":"Record income or expense"):modal?.kind==="goals"?"Set goals":modal?.kind==="investment-goals"?"Set goals":modal?.kind==="settings"?"Currency settings":modal?.kind==="quick-add"?"What would you like to add?":modal?.kind==="account"?"Your KoVault":"What is net worth?";
  return <div className="app-experience">
    <a href="#main-content" className="skip-link" onClick={e=>{e.preventDefault();document.getElementById("main-content")?.focus();}}>Skip to content</a>
    <header className="app-header experience-header"><div className="header-inner"><button className="brand-button" aria-label="KoVault Home" onClick={()=>navigate("home")}><Brand/></button><nav className="desktop-nav experience-nav" aria-label="Main navigation">{navItems.map(n=><button key={n.id} className={(page===n.id||(n.id==="money"&&page==="invest"))?"active":""} aria-current={(page===n.id||(n.id==="money"&&page==="invest"))?"page":undefined} onClick={()=>navigate(n.id)}><Icon name={n.icon}/><span>{n.name}</span></button>)}</nav><div className="header-actions"><span className="badge beta"><Icon name="lock"/>Private beta</span><button className="icon-btn header-quick-add" aria-label="Quick add" title="Add to KoVault" onClick={()=>open({kind:"quick-add"})}><Icon name="plus"/></button><button className="account-button" title="Account and settings" aria-label="Account and settings" onClick={()=>open({kind:"account"})}>{(displayName||"K").slice(0,1).toUpperCase()}</button></div></div></header>
    <main className="shell experience-shell" id="main-content" tabIndex={-1}><div className="app-test-note"><Icon name="lock"/><span><strong>Private testing only.</strong> Use fictional test values only; live customer data is not enabled.</span></div>
      {page==="home"&&<HomeView data={data} displayName={displayName} hidden={hidden} pending={pending} onToggle={()=>setHidden(!hidden)} onCurrency={changeCurrency} open={open} onMoney={navigateMoney} onInvest={view=>navigate("invest",view)} onGoals={()=>navigate("goals")} onCapture={()=>void send({kind:"wealth.snapshot"},"Net worth snapshot saved.")}/>}
      {(page==="money"||page==="invest")&&<div className="screen-tabs" role="group" aria-label="Money sections"><button className={page==="money"&&moneyView==="balances"?"selected":""} aria-pressed={page==="money"&&moneyView==="balances"} onClick={()=>navigate("money","balances")}>Balances</button><button className={page==="money"&&moneyView==="activity"?"selected":""} aria-pressed={page==="money"&&moneyView==="activity"} onClick={()=>navigate("money","activity")}>Activity</button><button className={page==="invest"?"selected":""} aria-pressed={page==="invest"} onClick={()=>navigate("invest","portfolio")}>Investments</button></div>}
      {page==="money"&&<MoneyScreen data={data} hidden={hidden} view={moneyView} onView={view=>navigate("money",view)} scope={scope} onScope={setScope} category={category} onCategory={setCategory} open={open}/>}
      {page==="invest"&&<InvestScreen data={data} hidden={hidden} view={investView} onView={view=>navigate("invest",view)} open={open} onGoals={()=>navigate("goals")} pending={pending} marketDataEnabled={marketDataEnabled} onUndoTrade={id=>void send({kind:"investment.trade.undo",id},"Investment transaction undone.")} onRefreshQuotes={()=>void send({kind:"quotes.refresh"},marketDataEnabled?"Investment prices refreshed.":"Sample prices refreshed.")}/>}
      {page==="goals"&&<GoalsScreen data={data} hidden={hidden} open={open} onInvest={view=>navigate("invest",view)}/>}
      <footer className="experience-footer"><span>KoVault Financial · Private beta</span><span>Know your money. Grow with confidence.</span><button className="link-button" onClick={()=>open({kind:"beta-guide"})}>Testing guide</button><button className="link-button" onClick={()=>open({kind:"feedback"})}>Give feedback</button><button className="link-button" onClick={()=>open({kind:"account"})}>Account & settings</button></footer>
    </main>
    <nav className="mobile-nav experience-mobile" style={{gridTemplateColumns:"repeat(3,minmax(0,1fr))"}} aria-label="Main navigation">{navItems.map(n=><button key={n.id} className={(page===n.id||(n.id==="money"&&page==="invest"))?"active":""} aria-current={(page===n.id||(n.id==="money"&&page==="invest"))?"page":undefined} aria-label={n.name} onClick={()=>navigate(n.id)}><span className="mobile-nav-icon"><Icon name={n.icon}/></span><span>{n.name}</span></button>)}</nav>
    <dialog ref={dialogRef} className={`dialog${modal?.kind==="quick-add"||modal?.kind==="account"?" action-dialog":""}`} aria-label={modalTitle} onCancel={e=>{e.preventDefault();close()}} onClose={()=>{if(modal&&!busyRef.current){setModal(null);setModalHistory([]);setStepBack(null);}}}>{modal&&<><div className="dialog-header">{(stepBack||modalHistory.length>0||canReturnToAdd)&&<button type="button" className="icon-btn dialog-back" aria-label="Go back" title="Go back" onClick={goBack} disabled={pending}><Icon name="back"/></button>}<div className="dialog-title"><span className="eyebrow">{modal.kind==="account"||modal.kind==="settings"?"Your preferences":"Your money, made simple"}</span><h2>{modalTitle}</h2></div><button type="button" className="icon-btn" aria-label="Close dialog" onClick={close} disabled={pending}><Icon name="close"/></button></div>{error&&<div className="form-error" role="alert">{error}</div>}
      {modal.kind==="trade"&&<TradeForm data={data} instrumentId={modal.instrumentId} {...formProps}/>}
      {modal.kind==="holding"&&<HoldingForm key={`holding-${modal.item?.id??modal.product??modal.category??modal.investment??"new"}`} item={modal.item} investment={modal.investment} category={modal.category} product={modal.product} marketDataEnabled={marketDataEnabled} holdings={data.holdings} registerBack={registerStepBack} onExisting={items=>open(items.length===1?{kind:"holding",item:items[0],investment:true}:{kind:"holding-group",items})} {...formProps}/>}
      {modal.kind==="holding-group"&&<div className="form-body"><p className="form-description">These records belong to the same investment. Their values are combined in your portfolio. Select a record to edit or remove it.</p>{modal.items.map((h,i)=><button type="button" className="action-choice" key={h.id} onClick={()=>open({kind:"holding",item:h,investment:true})}><span className="action-choice-icon"><Icon name="chart"/></span><span><strong>Holding {i+1} · {h.name.replace(/^Example /,"")}</strong><small>{hidden?"••••••":money(h.amountMinor,h.currency,true)}{h.unitsMicros!=null&&!hidden?" · "+unitsLabel(h.unitsMicros)+" units":""}</small></span><Icon name="edit"/></button>)}<Button variant="secondary" onClick={close}>Close</Button></div>}
      {modal.kind==="transaction"&&<TransactionForm key={`transaction-${modal.item?.id??modal.dividend??"new"}`} item={modal.item} dividend={modal.dividend} {...formProps}/>}
      {modal.kind==="goals"&&<GoalsForm {...formProps}/>} {modal.kind==="investment-goals"&&<InvestmentGoalsForm {...formProps}/>} {modal.kind==="settings"&&<SettingsForm {...formProps}/>}
      {modal.kind==="quick-add"&&<div className="action-menu"><ActionChoice icon="wallet" title="Add a balance" description="Savings, cash, personal assets or debts" onClick={()=>open({kind:"holding"})}/><ActionChoice icon="chart" title="Add an existing investment" description="Stocks, funds, property and other investments" onClick={()=>open({kind:"holding",investment:true})}/><ActionChoice icon="chart" title="Record investment transaction" description="A dated stock or ETF purchase or sale" onClick={()=>open({kind:"trade"})}/><ActionChoice icon="activity" title="Record income or expense" description="Money coming in or going out" onClick={()=>open({kind:"transaction"})}/><ActionChoice icon="income" title="Record a dividend" description="A payment you have received" onClick={()=>open({kind:"transaction",dividend:true})}/><ActionChoice icon="target" title="Set goals" description="Savings, net worth and investments" onClick={()=>open({kind:"goals"})}/></div>}
      {modal.kind==="account"&&<div className="action-menu"><div className="account-intro"><span className="account-button">{(displayName||"K").slice(0,1).toUpperCase()}</span><div><strong>{displayName||"Your account"}</strong><small>Private test account</small></div></div><div className="appearance-setting"><div className="appearance-label"><span className="action-choice-icon"><Icon name="moon"/></span><div><strong>Appearance</strong><small>Choose how KoVault looks</small></div></div><div className="appearance-options" role="group" aria-label="Appearance">{(["light","dark","system"] as const).map(mode=><button key={mode} type="button" aria-pressed={theme===mode} onClick={()=>changeTheme(mode)}>{mode==="light"?<Icon name="sun"/>:mode==="dark"?<Icon name="moon"/>:<Icon name="monitor"/>}{mode[0].toUpperCase()+mode.slice(1)}</button>)}</div></div><ActionChoice icon="edit" title="Edit preferred name" description="Choose how KoVault greets you" onClick={()=>{setPreferredName(s.preferredName??"");open({kind:"profile"})}}/><ActionChoice icon="settings" title="Currency settings" description="Display currency and reference rates" onClick={()=>open({kind:"settings"})}/><ActionChoice icon={hidden?"eye":"hidden"} title={hidden?"Show balances":"Hide balances"} description="Change the visibility of monetary values" onClick={()=>{setHidden(!hidden);close();}}/><ActionChoice icon="info" title="Testing guide" description="What to try during the beta" onClick={()=>open({kind:"beta-guide"})}/><ActionChoice icon="info" title="Feedback" description="Tell us about your experience" onClick={()=>open({kind:"feedback"})}/><ActionChoice icon="shield" title="Privacy information" description="How your test records are handled" onClick={()=>open({kind:"privacy"})}/><ActionChoice icon="download" title="Export my records" description="Download a CSV of your sample data" onClick={exportData}/><ActionChoice icon="close" title="Clear test records" description="Remove your saved fictional entries and settings" onClick={()=>open({kind:"beta-reset"})}/><div className="account-note"><Icon name="info"/><span>{marketDataEnabled?"Supported US and Nigerian market prices can be retrieved; personal records remain fictional. Bank connections are disabled.":"Bank connections and licensed quotes are not enabled in this beta. Enter public prices manually."}</span></div><form action={logout}><button className="button secondary signout-button" type="submit">Sign out</button></form></div>}
      {modal.kind==="profile"&&<form onSubmit={e=>{e.preventDefault();void send({kind:"profile.save",preferredName:preferredName.trim()},"Name updated.")}}><div className="form-body"><label className="field">What should KoVault call you?<input value={preferredName} onChange={e=>setPreferredName(e.target.value)} maxLength={50} autoComplete="given-name" placeholder="Your preferred name" required/></label></div><div className="dialog-actions"><Button type="submit" disabled={pending}>Save name</Button></div></form>}
      {modal.kind==="beta-guide"&&<BetaGuide onStart={()=>{try{localStorage.setItem("kovault-beta-guide-v1","1")}catch{}close()}}/>}
      {modal.kind==="privacy"&&<div className="form-body"><PrivacyNotice/><Button onClick={close}>Close</Button></div>}
      {modal.kind==="feedback"&&<FeedbackForm close={close}/>}
      {modal.kind==="beta-reset"&&<ResetBeta send={send} close={close} pending={pending}/>}
      {modal.kind==="about"&&<div className="form-body"><p>Net worth is everything you own, minus everything you owe. KoVault combines balances in different currencies using your selected exchange rates.</p><div className="form-tip">₦500,000 assets − ₦100,000 debt = ₦400,000 net worth</div><Button onClick={close}>Got it</Button></div>}
    </>}</dialog><div className={`toast ${toast?"visible":""}`} role="status" aria-live="polite">{toast}</div>
  </div>;
}
