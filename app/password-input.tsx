"use client";
import {useState} from "react";
import {Icon} from "./ui";
export function PasswordInput({name="password",label="Password",autoComplete="current-password",minLength}:{name?:string;label?:string;autoComplete?:string;minLength?:number}){
 const [visible,setVisible]=useState(false);
 return <label className="field">{label}<span style={{display:"flex",alignItems:"center",gap:8}}><input style={{flex:1,minWidth:0}} name={name} type={visible?"text":"password"} autoComplete={autoComplete} minLength={minLength} required/><button type="button" className="icon-btn" aria-label={visible?"Hide password":"Show password"} aria-pressed={visible} onClick={()=>setVisible(!visible)}><Icon name={visible?"hidden":"eye"}/></button></span></label>;
}
