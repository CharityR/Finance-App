"use client";
import {useFormStatus} from "react-dom";
export function AuthSubmit({creating}:{creating:boolean}){
 const {pending}=useFormStatus();
 return <button className="button primary" type="submit" disabled={pending} aria-busy={pending}>{pending?(creating?"Creating account…":"Signing in…"):(creating?"Create account":"Sign in")}</button>;
}
