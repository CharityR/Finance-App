import {Brand} from "../ui";
import {resendVerification} from "./actions";
import "../signin-panel.css";
export default async function VerifyEmail({searchParams}:{searchParams:Promise<{message?:string}>}){
 const {message}=await searchParams;
 return <main className="signin-page"><div className="signin-card"><Brand/><h1>Resend verification email</h1><p>Enter the email you used to register.</p>{message&&<p role="status">{message}</p>}<form action={resendVerification} className="signin-form"><label className="field">Email<input name="email" required type="email" autoComplete="email"/></label><button className="button primary" type="submit">Send verification email</button></form><a className="link-button" href="/">Back to sign in</a></div></main>;
}
