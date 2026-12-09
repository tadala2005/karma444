export const EVENT_MODES=["KARMA","EXTERNAL","EDITORIAL"] as const;
export function externalEventUrl(raw:unknown):string|null{
 if(typeof raw!=="string"||raw.length>500)return null;
 try{const u=new URL(raw.trim());return u.protocol==="https:"&&!u.username&&!u.password&&!u.port?u.href:null;}catch{return null;}
}
