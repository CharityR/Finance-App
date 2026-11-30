import {Brand} from "../ui";
import {requestPasswordReset} from "../auth-actions";
export const dynamic="force-dynamic";
export default async function ForgotPassword({searchParams}:{searchParams:Promise<{message?:string}>}){
 const {message}=await searchParams;
 return <main className="signin-page"><div className="signin-card"><Brand/><h1>Reset your password</h1><p>Enter your invited email address. Open the reset link in this same browser.</p>{message&&<p role="status">{message}</p>}<form action={requestPasswordReset} style={{display:"grid",gap:12}}><label className="field">Email<input name="email" type="email" autoComplete="email" required/></label><button className="button primary" type="submit">Send reset link</button></form><a className="link-button" href="/">Back to sign in</a></div></main>;
}
