'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ShoppingBag,Check,Minus,Plus,ArrowRight} from 'lucide-react';
import {useCart} from './cart-store';
import {track} from '@/lib/analytics-events';
import {availableVariantStock,colorSwatch,distinctOptions,type ShopVariant} from '@/lib/variant-choice';

type Product={id:string;slug:string;name?:string;title?:string;image:string;price:number;stock?:number;remaining?:number;category?:string};
export function AddToCart({item,kind='PRODUCT',variants=[],onVariantChange}:{item:Product;kind?:'PRODUCT'|'TICKET';variants?:ShopVariant[];onVariantChange?:(variant:ShopVariant|undefined)=>void}){
 const router=useRouter();const [size,setSize]=useState(''),[color,setColor]=useState(''),[qty,setQty]=useState(1),[added,setAdded]=useState(false);
 const add=useCart(s=>s.add),bag=useCart(s=>s.items),busy=useCart(s=>s.busy),ready=useCart(s=>s.ready),error=useCart(s=>s.error);
 const required=kind==='PRODUCT'&&(variants.length>0||/skull|headwear/i.test(`${item.name||''} ${item.category||''}`));
 const stock=kind==='TICKET'?item.remaining??0:item.stock??0;
 const matching=bag.filter(x=>x.id===item.id&&x.kind===kind);
 const totalInBag=matching.reduce((n,x)=>n+x.quantity,0);
 const remaining=(v:ShopVariant)=>availableVariantStock(stock,v.stock,totalInBag,matching.filter(x=>x.size?.trim().toLowerCase()===v.size.trim().toLowerCase()&&x.color?.trim().toLowerCase()===v.color.trim().toLowerCase()).reduce((n,x)=>n+x.quantity,0));
 const selected=variants.find(v=>v.size===size&&v.color===color);
 const available=required?(selected?remaining(selected):0):availableVariantStock(stock,stock,totalInBag,totalInBag);
 const canAdd=(!required||!!selected)&&available>=qty&&qty>0;
 const hasStock=stock>0&&(!required||variants.some(v=>v.stock>0));
 function choose(nextSize:string,nextColor:string){setSize(nextSize);setColor(nextColor);setQty(1);setAdded(false);const exact=variants.find(v=>v.size===nextSize&&v.color===nextColor);onVariantChange?.(exact);}
 function changeSize(v:string){choose(v,color&&variants.some(x=>x.size===v&&x.color===color&&remaining(x)>0)?color:'');}
 function changeColor(v:string){choose(size&&variants.some(x=>x.size===size&&x.color===v&&remaining(x)>0)?size:'',v);}
 async function addItem(){if(!canAdd||busy||!ready)return false;const saved=await add({id:item.id,kind,slug:item.slug,title:item.name||item.title||'',image:selected?.image||item.image,unitPrice:item.price,quantity:qty,size:required?size:undefined,color:required?color:undefined});if(saved){track('add_to_cart');setAdded(true);}return saved;}
 async function fast(){if(await addItem())router.push('/checkout');}
 const label=!hasStock?'SOLD OUT':required&&!size&&!color?'CHOOSE SIZE & COLOUR':required&&!size?'SELECT SIZE':required&&!color?'SELECT COLOUR':available===0?'STOCK LIMIT REACHED':qty>available?'REDUCE QUANTITY':added?'ADDED TO BAG':kind==='TICKET'?'BUY TICKETS':'ADD TO BAG';
 return <div className="purchase-actions">
 {error&&<p className="error-msg" role="alert">{error} <button type="button" onClick={()=>void useCart.getState().load()}>Refresh bag</button></p>}
 {required&&<><div className="variant-selection-head"><span className="eyebrow">YOUR SELECTION</span>{(size||color)&&<button type="button" className="plain-back" onClick={()=>choose('','')}>CLEAR</button>}</div>
 <div className="size-picker"><span>01 / SIZE {size&&` — ${size}`}</span><div>{distinctOptions(variants,'size').map(option=>{const selectable=variants.some(v=>v.size===option&&remaining(v)>0);return <button key={option} type="button" disabled={!selectable} aria-pressed={size===option} className={size===option?'selected':''} onClick={()=>changeSize(option)}>{option}{!selectable?' · UNAVAILABLE':''}</button>;})}</div></div>
 <div className="size-picker color-picker"><span>02 / COLOUR {color&&` — ${color}`}</span><div>{distinctOptions(variants,'color').map(option=>{const options=variants.filter(v=>v.color===option);const selectable=options.some(v=>remaining(v)>0);const swatch=options.find(v=>v.size===size)?.swatch||options.find(v=>v.swatch)?.swatch;return <button key={option} type="button" disabled={!selectable} aria-pressed={color===option} className={`color-choice ${color===option?'selected':''}`} onClick={()=>changeColor(option)}><i style={{background:colorSwatch(option,swatch)}}/>{option}{!selectable?' · UNAVAILABLE':''}</button>;})}</div></div>
 {size&&color&&selected?<p className="variant-availability" aria-live="polite">{available>0?`${available} more available to add`:'Unavailable to add'} — {size} / {color}</p>:<p className="subtle">Choose in either order. If the combination is unavailable, changing an option clears the incompatible selection.</p>}
 {!variants.length&&<p className="error-msg">Size and colour options have not been configured yet.</p>}</>}
 <div className="purchase-control"><div className="quantity-control"><button type="button" aria-label="Decrease quantity" disabled={qty<=1} onClick={()=>{setQty(n=>Math.max(1,n-1));setAdded(false);}}><Minus size={16}/></button><span>{qty}</span><button type="button" aria-label="Increase quantity" disabled={qty>=available} onClick={()=>{setQty(n=>Math.min(available,n+1));setAdded(false);}}><Plus size={16}/></button></div><button type="button" disabled={!canAdd||busy||!ready} className={`btn ${kind==='TICKET'?'orange':'dark'} grow`} onClick={kind==='TICKET'?fast:addItem}>{added&&canAdd?<Check size={18}/>:<ShoppingBag size={18}/>} {label}</button></div>
 <button type="button" disabled={!canAdd||busy||!ready} className={`btn ${kind==='TICKET'?'outline':'orange'} fill`} style={{width:'100%',marginTop:12}} onClick={kind==='TICKET'?addItem:fast}>{kind==='TICKET'?'ADD TO BAG':'FAST CHECKOUT'}<ArrowRight size={18}/></button>
 <p className="subtle">Fast checkout includes other items already in your bag. No account is required. Stock is confirmed when the order is reserved.</p>
 </div>;
}
