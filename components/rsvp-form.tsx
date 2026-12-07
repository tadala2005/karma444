'use client';
import { Turnstile } from "./turnstile";

import {useState} from 'react';
import {Check,ArrowRight} from 'lucide-react';
export function RsvpForm({eventId}:{eventId:string}){
 const [turnstileToken,setTurnstileToken]=useState("");const [challengeReset,setChallengeReset]=useState(0);
 const [form,setForm]=useState({name:'',email:''}),[state,setState]=useState<'idle'|'busy'|'done'>('idle'),[error,setError]=useState('');
 async function submit(e:React.FormEvent){e.preventDefault();setState('busy');setError('');try{const res=await fetch('/api/rsvp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({eventId,...form,turnstileToken})});const data=await res.json();if(!res.ok)throw new Error(data.error||'Unable to RSVP');setState('done');}catch(e:any){setError(e.message);setState('idle');setTurnstileToken('');setChallengeReset(x=>x+1);}}
 if(state==='done')return <div className="success-panel"><Check size={24}/><h3>CHECK YOUR EMAIL.</h3><p>A confirmation link will be sent to {form.email}. Your seat is not held until you confirm.</p></div>;
 return <form className="rsvp-form" onSubmit={submit}><p className="eyebrow">FREE EVENT · LIMITED SPACE</p><h3>YOUR NAME ON THE LIST.</h3><label>FULL NAME<input value={form.name} minLength={2} onChange={e=>setForm({...form,name:e.target.value})} required placeholder="Your name"/></label><label>EMAIL ADDRESS<input value={form.email} type="email" onChange={e=>setForm({...form,email:e.target.value})} required placeholder="you@example.com"/></label><Turnstile action="rsvp" onToken={setTurnstileToken} reset={challengeReset}/>{error&&<p className="error-msg">{error}</p>}<button className="btn orange fill" disabled={state==='busy'||Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!turnstileToken)}>{state==='busy'?'RESERVING...':'SAVE MY SPOT'} <ArrowRight size={18}/></button></form>
}
