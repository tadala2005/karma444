import Image from 'next/image';
// Existing catalogues accept arbitrary HTTPS images. Preserve them as unoptimised URLs rather than reject at runtime.
export function KarmaImage({src,alt,sizes='(max-width: 700px) 100vw, 50vw',priority=false,className}:{src:string;alt:string;sizes?:string;priority?:boolean;className?:string}){
 let supported=false;try{const u=new URL(src);supported=u.protocol==='https:'&&(u.hostname==='images.unsplash.com'||(u.hostname.endsWith('.supabase.co')&&u.pathname.startsWith('/storage/v1/object/public/karma-media/')));}catch{supported=src.startsWith('/')&&!src.startsWith('//');}
 // The Netlify image adapter must only optimise the configured project. Other existing hosts remain functional.
 const configured=process.env.NEXT_PUBLIC_SUPABASE_IMAGE_HOST;
 if(src.startsWith('https://')&&!src.startsWith('https://images.unsplash.com/')&&(!configured||!src.startsWith(`https://${configured}/storage/v1/object/public/karma-media/`)))supported=false;
 return <Image src={src} alt={alt} width={1200} height={900} sizes={sizes} priority={priority} unoptimized={!supported} className={className} style={{objectFit:'cover'}}/>;
}
