import {Brand} from "../../ui";
import {confirmEmail} from "./actions";
import "../../signin-panel.css";
export const dynamic="force-dynamic";
export default async function Confirm({searchParams}:{searchParams:Promise<{token_hash?:string}>}){
 const {token_hash}=await searchParams;
 return <main className="signin-page"><div className="signin-card"><Brand/><h1>Confirm your email</h1><p>Verify your email address to finish creating your KoVault account.</p>{token_hash&&typeof token_hash==="string"&&token_hash.length<=256?<form className="signin-form" action={confirmEmail}><input type="hidden" name="token_hash" value={token_hash}/><button className="button primary" type="submit">Confirm email</button></form>:<p role="status">This link is incomplete. Try signing in or request a new verification email.</p>}<a className="link-button" href="/">Back to sign in</a></div></main>;
}
