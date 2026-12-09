export const ANALYTICS_EVENTS=["product_view","add_to_cart","begin_checkout","payment_redirect","payment_error"] as const;
export type AnalyticsEvent=typeof ANALYTICS_EVENTS[number];
export function track(event:AnalyticsEvent){
 if(process.env.NEXT_PUBLIC_KARMA_ANALYTICS_ENABLED!=="true"||typeof window==="undefined")return;
 try{if(sessionStorage.getItem("karma-analytics-choice")!=="yes")return;
 void fetch("/api/analytics",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",keepalive:true,body:JSON.stringify({event})}).catch(()=>{});}catch{}
}
