import {betaUser} from "../lib/supabase";
import {login,register,logout} from "./auth-actions";
import {readBeta} from "../lib/beta-db";
import {marketDataConfigured} from "../lib/market-provider";

import Dashboard from "./dashboard";
import { Brand, Icon } from "./ui";
import "./signin-panel.css";
import {PasswordInput} from "./password-input";
import {AuthSubmit} from "./auth-submit";


export const dynamic="force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<{message?:string;mode?:string}>}){
  const {client,user,hasSession}=await betaUser();const {message,mode}=await searchParams;const creating=mode==="register";
  if(!user)return <main className="signin-page"><div className="signin-card"><Brand/><span className="eyebrow">Private beta · KoVault V2</span><h1>Know your money. Build your wealth.</h1><p>Track your savings, investments and debts in one place. See how your net worth changes over time.</p><h2>{creating?"Create your beta account":"Welcome to KoVault"}</h2><p>{creating?"Use your email address to create an account.":"Sign in if you already created an account."}</p>{message&&<p role="status">{message}</p>}<form action={creating?register:login} className="signin-form"><label className="field">Email<input name="email" type="email" autoComplete="email" required/></label><PasswordInput key={creating?"register":"login"} autoComplete={creating?"new-password":"current-password"} minLength={creating?12:undefined}/>{creating&&<small className="field-hint">Use a unique password with at least 12 characters.</small>}<AuthSubmit creating={creating}/>{!creating&&<a className="button secondary" href="/?mode=register">Create beta account</a>}</form>{!creating&&<a className="link-button signin-forgot" href="/verify-email">Resend verification email</a>}{creating?<a className="link-button signin-forgot" href="/">Already have an account? Sign in</a>:<a className="link-button signin-forgot" href="/forgot-password">Forgot password?</a>}{hasSession&&<p role="status">Your account is signed in but beta access is not active in this browser. Reopen your original beta invitation link, then sign in if prompted.</p>}{hasSession&&<form className="signin-session" action={logout}><button className="link-button">Sign out of this session</button></form>}<div className="signin-note">The beta is for fictional test entries only. Real financial records and bank connections are not enabled yet.</div></div><aside className="signin-visual" aria-label="Illustrative KoVault dashboard preview">
  <div className="signin-preview">
    <div className="signin-preview-top"><div><Brand/><span className="preview-caption">Example portfolio</span></div></div>
    <div className="preview-net"><div className="preview-net-heading"><span>Total net worth</span><span>NGN ₦</span></div><strong>₦4,800,000</strong><div className="preview-net-stats"><div><span>What you own</span><b>₦5,400,000</b></div><div><span>What you owe</span><b>₦600,000</b></div></div></div>
    <div className="preview-chart"><div className="preview-section-heading"><h3>Net worth over time</h3><span>All time</span></div><div className="preview-change">+₦1,200,000</div><svg viewBox="0 0 320 102" role="img" aria-label="Demo net worth increases from 3.6 million naira to 4.8 million naira over six months"><defs><linearGradient id="signin-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#86b875" stopOpacity=".24"/><stop offset="100%" stopColor="#86b875" stopOpacity="0"/></linearGradient></defs><path d="M6 16H314M6 49H314M6 82H314" stroke="#dce8dc" fill="none" strokeDasharray="3 4"/><path d="M6 82 L67 63 L129 67 L191 38 L252 43 L314 16 L314 96 L6 96Z" fill="url(#signin-chart-fill)"/><polyline points="6,82 67,63 129,67 191,38 252,43 314,16" stroke="#26764b" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/><circle cx="314" cy="16" r="4" fill="#26764b" stroke="#fff" strokeWidth="2"/></svg><div className="preview-chart-axis"><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span></div></div>
    <div className="preview-allocation"><div className="preview-section-heading"><h3>Your money at a glance</h3></div><div className="preview-money-grid"><div><span className="preview-money-icon"><Icon name="chart"/></span><span>Investments</span><strong>₦3,240,000</strong></div><div><span className="preview-money-icon"><Icon name="wallet"/></span><span>Savings</span><strong>₦1,350,000</strong></div><div><span className="preview-money-icon"><Icon name="house"/></span><span>Other assets</span><strong>₦810,000</strong></div></div></div>
    
  </div>
</aside></main>;
  try{
    const {payload:data}=await readBeta(client,user.id);
    return <Dashboard initialData={data} displayName="" signOutPath="/" marketDataEnabled={marketDataConfigured()}/>;
  }catch{return <main className="signin-page"><div className="signin-card"><Brand/><span className="eyebrow">Private beta</span><h1>Your dashboard couldn't load.</h1><p>We couldn't reach your account records just now. Your information has not been changed.</p><a className="button primary" href="/">Try again</a></div></main>;}
}
