import {betaUser} from "../lib/supabase";
import {login,register,logout} from "./auth-actions";
import {readBeta} from "../lib/beta-db";
import {marketDataConfigured} from "../lib/market-provider";

import Dashboard from "./dashboard";
import { Brand, Icon } from "./ui";
import "./signin-panel.css";
import {PasswordInput} from "./password-input";


export const dynamic="force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<{message?:string;mode?:string}>}){
  const {client,user}=await betaUser();const {message,mode}=await searchParams;const creating=mode==="register";
  if(!user)return <main className="signin-page"><div className="signin-card"><Brand/><span className="eyebrow">Private beta · KoVault V2</span><h1>Understand your wealth.</h1><p>Track your net worth, investments and goals in one place, so you can make informed decisions about your money.</p><h2>{creating?"Create your beta account":"Welcome to KoVault"}</h2><p>{creating?"Use the email address you were invited with.":"Sign in if you already created an account."}</p>{message&&<p role="status">{message}</p>}<form action={creating?register:login} style={{display:"grid",gap:12}}><label className="field">Email<input name="email" type="email" autoComplete="email" required/></label><PasswordInput key={creating?"register":"login"} autoComplete={creating?"new-password":"current-password"} minLength={creating?12:undefined}/>{creating&&<small className="field-hint">Use a unique password with at least 12 characters.</small>}<button className="button primary" type="submit">{creating?"Create account":"Sign in"}</button></form>{creating?<a className="link-button" href="/">Already have an account? Sign in</a>:<><a className="button secondary" href="/?mode=register">New here? Create an account</a><a className="link-button" href="/forgot-password">Forgot password?</a></>}<form action={logout}><button className="link-button">Sign out of an existing session</button></form><div className="signin-note">The beta is for fictional test entries only. Real financial records and bank connections are not enabled yet.</div></div><aside className="signin-visual" aria-label="What you can do with KoVault"><div className="signin-capabilities"><div className="signin-capabilities-kicker">YOUR FINANCIAL PICTURE</div><h2>Clarity beyond your balance.</h2><div className="signin-feature"><span className="signin-feature-icon"><Icon name="wallet"/></span><div><h3>Net worth</h3><p>Everything you own and owe.</p></div></div><div className="signin-feature"><span className="signin-feature-icon"><Icon name="chart"/></span><div><h3>Investments</h3><p>Understand your portfolio and its progress.</p></div></div><div className="signin-feature"><span className="signin-feature-icon"><Icon name="target"/></span><div><h3>Goals</h3><p>Know what it takes to reach your next milestone.</p></div></div><div className="signin-feature-footer"><Icon name="shield"/> Your financial picture, at your pace.</div></div></aside></main>;
  try{
    const {payload:data}=await readBeta(client,user.id);
    return <Dashboard initialData={data} displayName="" signOutPath="/" marketDataEnabled={marketDataConfigured()}/>;
  }catch{return <main className="signin-page"><div className="signin-card"><Brand/><span className="eyebrow">Private beta</span><h1>Your dashboard couldn't load.</h1><p>We couldn't reach your account records just now. Your information has not been changed.</p><a className="button primary" href="/">Try again</a></div></main>;}
}
