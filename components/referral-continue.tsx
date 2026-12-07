"use client";
import {useState} from "react";
export function ReferralContinue({slug}:{slug:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function choose(accept:boolean){if(busy)return;setBusy(true);setError("");try{const r=await fetch("/api/referral",{method:accept?"POST":"DELETE",...(accept?{headers:{"Content-Type":"application/json"},body:JSON.stringify({slug})}:{})});if(!r.ok)throw new Error("Referral preference unavailable. Please retry.");window.location.assign(`/artists/${encodeURIComponent(slug)}`);}catch(e){setError(e instanceof Error?e.message:"Referral unavailable");setBusy(false);}}
 return <div><div className="inline-links"><button type="button" className="btn orange" disabled={busy} onClick={()=>void choose(true)}>{busy?"CONTINUING...":"CONTINUE & SUPPORT"}</button><button type="button" className="btn outline" disabled={busy} onClick={()=>void choose(false)}>CONTINUE WITHOUT REFERRAL</button></div>{error&&<p role="alert">{error}</p>}</div>;
}
