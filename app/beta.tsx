"use client";
import {useState} from "react";
import {Button} from "./ui";
import type {Send} from "./forms";

export function BetaGuide({onStart}:{onStart:()=>void}){
 return <div className="form-body">
  <p className="form-description">Welcome to KoVault's December closed beta. Help us learn whether one dashboard makes managing money easier.</p>
  <div className="form-tip"><strong>Use invented financial figures only.</strong><br/>Do not enter actual balances, account numbers, bank credentials or other identifying financial information. Enter published market prices for test holdings. Exchange rates are reference rates, not retail quotes or investment advice.</div>
  <h3>Try these five things</h3>
  <ol style={{paddingLeft:"1.5rem",display:"grid",gap:".65rem"}}>
   <li>Add a savings balance and an emergency fund.</li>
   <li>Track a stock, fund or fixed-income investment.</li>
   <li>Record an income and an expense.</li>
   <li>Set a goal and review your net worth.</li>
   <li>Edit a record, then share feedback.</li>
  </ol>
  <PrivacyNotice/>
  <Button onClick={onStart}>Start testing</Button>
 </div>;
}
export function PrivacyNotice(){
 return <div className="form-tip">
  <strong>Beta privacy information</strong>
  <p>KoVault is operated by the person who invited you. Supabase handles account sign-in; KoVault receives your verified email and account identifier. Your fictional entries, settings and goals are stored under that identifier so they persist between visits. The beta is hosted on Vercel and records are stored in Supabase.</p>
  <p>We use these records to provide the testing experience. No bank connection or licensed stock quote feed is enabled in this beta. Public reference exchange rates are fetched without transmitting your account records. Feedback is copied on your device and only shared if you send it to the organizer.</p>
  <p>You can export or clear your KoVault test records in Account &amp; settings. Test records persist until deleted; platform logs and backups may have separate retention. Contact the organizer through your invitation channel about access, correction, deletion, or privacy questions. You may also contact the Nigeria Data Protection Commission.</p>
 </div>;
}
export function FeedbackForm({close}:{close:()=>void}){
 const [task,setTask]=useState("Getting started"),[rating,setRating]=useState(""),[note,setNote]=useState(""),[copied,setCopied]=useState(false);
 const message="KoVault beta feedback\nArea: "+task+"\nEase of use: "+(rating||"Not rated")+"\nFeedback: "+note.trim();
 async function copy(){try{await navigator.clipboard.writeText(message);setCopied(true);}catch{setCopied(false);}}
 return <div className="form-body">
  <p className="form-description">Tell us what worked or what was confusing. Do not include real financial figures or account details.</p>
  <label className="field">Which area?<select value={task} onChange={e=>{setTask(e.target.value);setCopied(false)}}>{["Getting started","Dashboard","Balances","Investments","Income and expenses","Goals","Mobile or performance","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="field">How easy was it?<select value={rating} onChange={e=>{setRating(e.target.value);setCopied(false)}}><option value="">Choose a rating</option>{["Very difficult","Difficult","Neutral","Easy","Very easy"].map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="field">What happened?<textarea rows={5} maxLength={1500} value={note} onChange={e=>{setNote(e.target.value);setCopied(false)}} style={{width:"100%",padding:12,borderRadius:10,border:"1px solid var(--line)",background:"var(--surface,transparent)",color:"var(--ink)",font:"inherit",resize:"vertical"}}/></label>
  <Button onClick={copy} disabled={!note.trim()||!rating}>{copied?"Copied!":"Copy feedback"}</Button>
  <p className="fine-print" role="status">{copied?"Paste and send this to the person who invited you.":"Send the copied feedback through your invitation channel. Nothing is sent automatically."}</p>
  <details><summary>View feedback text</summary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{message}</pre></details>
  <Button variant="secondary" onClick={close}>Close</Button>
 </div>;
}
export function ResetBeta({send,close,pending}:{send:Send;close:()=>void;pending:boolean}){
 const [confirmation,setConfirmation]=useState("");
 return <div className="form-body"><p>This permanently clears your saved KoVault balances, transactions, goals and currency settings. It does not delete your sign-in account or change your access. Export first if you want a copy.</p><label className="field">Type RESET to confirm<input value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off"/></label><Button variant="danger" disabled={pending||confirmation!=="RESET"} onClick={()=>void send({kind:"beta.reset",confirmation:"RESET"},"Your KoVault test records were cleared.")}>Clear my test records</Button><Button variant="secondary" disabled={pending} onClick={close}>Cancel</Button></div>;
}
