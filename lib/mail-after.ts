import {after} from "next/server";
import {sendQueuedMail} from "./mail";
// Called in route handlers after the durable database transaction commits.
// A failed immediate send never rolls back a payment or suppresses scheduled retry.
export function dispatchMail(key:string){
 try{after(async()=>{try{await sendQueuedMail(1,key);}catch{console.error("[KARMA] Immediate email delivery unavailable; scheduled retry retained.");}});}catch{console.error("[KARMA] Post-response email scheduling unavailable; scheduled retry retained.");}
}
