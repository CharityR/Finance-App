import {Brand} from "../ui";
import {updatePassword} from "../auth-actions";
import {betaUser} from "../../lib/supabase";
import {redirect} from "next/navigation";
export const dynamic="force-dynamic";
export default async function ResetPassword({searchParams}:{searchParams:Promise<{message?:string}>}){
 const {user}=await betaUser();if(!user)redirect("/forgot-password?message=Request+a+new+password+reset+link.");
 const {message}=await searchParams;
 return <main className="signin-page"><div className="signin-card"><Brand/><h1>Choose a new password</h1><p>Use a unique password of at least 12 characters.</p>{message&&<p role="status">{message}</p>}<form action={updatePassword} style={{display:"grid",gap:12}}><label className="field">New password<input name="password" type="password" autoComplete="new-password" required minLength={12}/></label><label className="field">Confirm password<input name="confirm" type="password" autoComplete="new-password" required minLength={12}/></label><button className="button primary" type="submit">Update password</button></form><a className="link-button" href="/">Cancel</a></div></main>;
}
