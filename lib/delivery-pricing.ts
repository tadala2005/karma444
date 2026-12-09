import {DELIVERY_OPTIONS} from "./delivery";
export type DeliveryRate={method:string;city:string;fee:number};
export function parseDeliveryRates(raw:string|undefined):DeliveryRate[]{
 if(!raw)return [];try{const data:unknown=JSON.parse(raw);if(!Array.isArray(data)||data.length>200)return [];
 const rates:DeliveryRate[]=[];const keys=new Set<string>();
 for(const row of data){if(!row||typeof row!=="object"||!DELIVERY_OPTIONS.some(o=>o.value===row.method&&o.value!=="OTHER"&&o.value!=="PICKUP")||typeof row.city!=="string"||!row.city.trim()||row.city.trim().length>80||!Number.isSafeInteger(row.fee)||row.fee<0||row.fee>50_000_000)return [];
 const city=row.city.trim().toLowerCase();const key=row.method+":"+city;if(keys.has(key))return [];keys.add(key);rates.push({method:row.method,city,fee:row.fee});}
 return rates;}catch{return [];}
}
// null = fee must be separately confirmed; zero is a real, free quote.
export function deliveryFee(rates:readonly DeliveryRate[],method:string,city:string,physical:boolean):number|null{
 if(!physical||method==="PICKUP")return 0;
 return rates.find(r=>r.method===method&&r.city===city.trim().toLowerCase())?.fee??null;
}
