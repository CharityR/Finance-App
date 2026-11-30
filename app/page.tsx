import {betaUser} from "../lib/supabase";
import {login,register,logout} from "./auth-actions";
import {readBeta} from "../lib/beta-db";

import Dashboard from "./dashboard";
import { Brand } from "./ui";


export const dynamic="force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<{message?:string}>}){
  const {client,user}=await betaUser();const message=(await searchParams).message;
  if(!user)return <main className="signin-page"><div className="signin-card"><Brand/><span className="eyebrow">Private beta · KoVault V2</span><h1>One place for your whole financial life.</h1><p>Bring investments, savings, debt and everyday money together. Use the email you were invited with. If you already have an account, sign in; otherwise create a beta account.</p>{message&&<p role="status">{message}</p>}<form action={login} style={{display:"grid",gap:12}}><label className="field">Email<input name="email" type="email" autoComplete="email" required/></label><label className="field">Password<input name="password" type="password" autoComplete="current-password" required/></label><button className="button primary" type="submit">Sign in</button><button className="button secondary" formAction={register}>Create beta account</button></form><a className="link-button" href="/forgot-password">Forgot password?</a><form action={logout}><button className="link-button">Sign out of an existing session</button></form><div className="signin-note">The beta is for fictional test entries only. Real financial records and bank connections are not enabled yet.</div></div><div className="signin-visual"><div className="visual-card"><span>YOUR MONEY, SIMPLIFIED</span><strong>Make every naira count.</strong><div className="visual-lines"><i/><i/><i/></div><div className="visual-coins"><b>₦</b><b>$</b><b>£</b></div></div></div></main>;
  try{
    const {payload:data}=await readBeta(client,user.id);
    return <Dashboard initialData={data} displayName={user.email?.split("@")[0]||"there"} signOutPath="/" marketDataEnabled={false}/>;
  }catch{return <main className="signin-page"><div className="signin-card"><Brand/><span className="eyebrow">Private beta</span><h1>Your dashboard couldn't load.</h1><p>We couldn't reach your account records just now. Your information has not been changed.</p><a className="button primary" href="/">Try again</a></div></main>;}
}
