"use client";
import {useState,useRef,type ReactNode} from "react";
export function AuthForm({creating,children}:{creating:boolean;children:ReactNode}){
 const [pending,setPending]=useState(false),busy=useRef(false);
 return <form action="/auth/session" method="post" className="signin-form" onSubmit={e=>{if(busy.current){e.preventDefault();return;}busy.current=true;setPending(true);}}><input type="hidden" name="mode" value={creating?"register":"login"}/>{children}<button className="button primary" type="submit" disabled={pending} aria-busy={pending}>{pending?(creating?"Creating account…":"Signing in…"):(creating?"Create account":"Sign in")}</button></form>;
}
