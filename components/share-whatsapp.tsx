import {Share2} from "lucide-react";
export function ShareWhatsApp({path,title}:{path:string;title:string}){
 if(!/^\/(shop|events|artists|culture)\/[a-zA-Z0-9_-]+$/.test(path))return null;
 let url:URL;try{const origin=new URL(process.env.NEXT_PUBLIC_APP_URL||"");if(origin.protocol!=="https:")return null;url=new URL(path,origin);}catch{return null;}
 const href="https://wa.me/?text="+encodeURIComponent(`${title} | Karma Curated\n${url.href}`);
 return <a className="btn outline" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Share ${title} on WhatsApp`}><Share2 size={16}/> SHARE ON WHATSAPP</a>;
}
