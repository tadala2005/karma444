'use client';
import Script from 'next/script';
import {useEffect,useRef,useState} from 'react';
type Widget={render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void;reset:(id:string)=>void};
function widget(){return (window as unknown as {turnstile?:Widget}).turnstile;}
export function Turnstile({action,onToken,reset}:{action:string;onToken:(token:string)=>void;reset:number}){
 const site=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;const host=useRef<HTMLDivElement>(null);const id=useRef<string|null>(null);const callback=useRef(onToken);callback.current=onToken;const [ready,setReady]=useState(false);
 useEffect(()=>{if(!ready||!host.current||!site)return;const api=widget();if(!api)return;id.current=api.render(host.current,{sitekey:site,action,callback:(t:string)=>callback.current(t),'expired-callback':()=>callback.current(''),'error-callback':()=>callback.current(''),theme:'auto',size:'flexible'});return()=>{if(id.current!==null)api.remove(id.current);id.current=null;};},[ready,site,action]);
 useEffect(()=>{if(id.current!==null)widget()?.reset(id.current);},[reset]);
 if(!site)return null;return <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setReady(true)}/><div ref={host}/></>;
}
