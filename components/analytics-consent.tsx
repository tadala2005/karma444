"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {track} from "@/lib/analytics-events";
export function AnalyticsConsent(){
 const path=usePathname();const [choice,setChoice]=useState<string|null>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{try{setChoice(sessionStorage.getItem("karma-analytics-choice"));}catch{}setReady(true);},[]);
 useEffect(()=>{if(choice!=="yes")return;if(/^\/shop\/[^/]+$/.test(path))track("product_view");if(path==="/checkout")track("begin_checkout");},[path,choice]);
 if(process.env.NEXT_PUBLIC_KARMA_ANALYTICS_ENABLED!=="true"||!ready)return null;
 function save(value:string){try{sessionStorage.setItem("karma-analytics-choice",value);}catch{}setChoice(value);}
 return <section aria-label="Optional analytics preferences" style={{padding:"12px 5%",fontSize:12,background:"#f5f2eb",color:"#171717"}}>{choice===null?<><p>Help Karma improve shopping with anonymous, aggregate activity counts. No names, contact details or order references are sent. Optional for this tab. <a href="/privacy">Privacy</a>.</p><button className="btn outline" onClick={()=>save("yes")}>ALLOW ANALYTICS</button> <button className="btn outline" onClick={()=>save("no")}>DECLINE</button></>:<button type="button" onClick={()=>save(choice==="yes"?"no":"yes")}>Optional analytics: {choice==="yes"?"on — turn off":"off — turn on"}</button>}</section>;
}
