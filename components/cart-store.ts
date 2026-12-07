"use client";
import { create } from 'zustand';
export type CartItem={kind:'PRODUCT'|'TICKET';id:string;slug:string;title:string;image:string;unitPrice:number;quantity:number;size?:string;color?:string};
type Line=Pick<CartItem,'kind'|'id'|'quantity'|'size'|'color'>;
type Store={items:CartItem[];ready:boolean;busy:boolean;error:string;load:()=>Promise<boolean>;reset:()=>void;add:(item:CartItem)=>Promise<boolean>;remove:(id:string,kind:CartItem['kind'],size?:string,color?:string)=>Promise<boolean>;quantity:(id:string,kind:CartItem['kind'],size:string|undefined,color:string|undefined,quantity:number)=>Promise<boolean>};
const identity=(x:Line)=>({id:x.id,kind:x.kind,size:x.size||undefined,color:x.color||undefined,quantity:x.quantity});
let queue:Promise<unknown>=Promise.resolve();let generation=0;let loading:Promise<boolean>|null=null;
export const useCart=create<Store>((set,get)=>{
 function task(action?:unknown):Promise<boolean>{
  const current=generation;
  const operation=queue.then(async()=>{
   if(current!==generation)return false;
   set({busy:true,error:''});
   try{
    let input=action;
    if(!input){try{const old=JSON.parse(localStorage.getItem('karma-cart-v2')||'null');if(Array.isArray(old?.state?.items)&&old.state.items.length)input={action:'import',lines:old.state.items.slice(0,25).map(identity)};}catch{}}
    const r=await fetch('/api/cart',{cache:'no-store',credentials:'same-origin',...(input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{})});
    const data=await r.json();if(!r.ok)throw new Error(data.error||'Unable to update your bag.');
    if(!action&&input){try{localStorage.removeItem('karma-cart-v2');}catch{}}
    if(current!==generation)return false;
    set({items:data.items,ready:true});return true;
   }catch(e){if(current===generation)set({error:e instanceof Error?e.message:'Bag unavailable.'});return false;}
   finally{if(current===generation)set({busy:false});}
  });queue=operation.catch(()=>{});return operation;
 }
 return {items:[],ready:false,busy:false,error:'',load:()=>{if(loading)return loading;const result=task();loading=result;void result.finally(()=>{if(loading===result)loading=null;});return result;},reset:()=>{generation++;loading=null;set({items:[],ready:false,busy:false,error:''});},add:item=>task({action:'add',line:identity(item)}),remove:(id,kind,size,color)=>task({action:'remove',line:{id,kind,size,color,quantity:1}}),quantity:(id,kind,size,color,quantity)=>task({action:'quantity',line:{id,kind,size,color,quantity}})};
});
