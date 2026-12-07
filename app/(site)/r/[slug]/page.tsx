import {notFound} from "next/navigation";
import {artist} from "@/lib/catalog";
import {ReferralContinue} from "@/components/referral-continue";
export const dynamic="force-dynamic";
export const metadata={title:"Support a creator",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;if(!/^[a-z0-9-]{1,180}$/.test(slug))notFound();const a=await artist(slug);if(!a)notFound();
 return <main className="main-container page-pad"><p className="eyebrow">KARMA / CREATOR LINK</p><h1 className="page-title">SUPPORT {a.name}.</h1><p>You can choose to associate your next purchases over the next seven days with this creator's referral link. This does not change your price or guarantee a creator payout.</p><ReferralContinue slug={a.slug}/></main>;
}
