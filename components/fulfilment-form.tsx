"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
type Props={id:string;version:string;courier:string|null;trackingReference:string|null;deliveryQuote:number|null;shippingFee?:number|null;note:string|null};
export function FulfilmentForm(p:Props){
 const router=useRouter();const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 return <form className="market-form" onSubmit={async e=>{
  e.preventDefault();if(busy)return;setBusy(true);setMessage("");const data=new FormData(e.currentTarget);const quote=String(data.get("quote")??"");
  try{const r=await fetch(`/api/admin/orders/${p.id}/fulfilment`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({courier:String(data.get("courier")||""),trackingReference:String(data.get("tracking")||""),deliveryQuote:quote===""?null:Number(quote),note:String(data.get("note")||""),version:p.version})});const result=await r.json();if(!r.ok)throw new Error(result.error||"Save failed");setMessage("Saved. Customer order updated.");router.refresh();}catch(e){setMessage(e instanceof Error?e.message:"Save failed");}finally{setBusy(false);}
 }}><label>Assigned courier<input name="courier" maxLength={100} defaultValue={p.courier||""}/></label><label>Tracking reference<input name="tracking" maxLength={120} defaultValue={p.trackingReference||""}/></label>{p.shippingFee==null?<label>Separate fee quote (MWK)<input name="quote" type="number" min={0} max={50000000} step={1} defaultValue={p.deliveryQuote??""}/></label>:<p>Delivery already included in checkout: MWK {p.shippingFee}</p>}<label>Customer-facing pickup or delivery instructions<textarea name="note" maxLength={500} defaultValue={p.note||""}/></label><button className="btn outline" disabled={busy}>{busy?"SAVING...":"SAVE DELIVERY DETAILS"}</button>{message&&<p role="status">{message}</p>}</form>;
}
