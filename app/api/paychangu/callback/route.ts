import { NextRequest, NextResponse } from 'next/server';
export async function GET(req:NextRequest){
  const ref=req.nextUrl.searchParams.get('tx_ref');
  // Return quickly to the order page; webhook and explicit verification handle settlement.
  const target=new URL('/order',process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin);
  if(ref && /^KARMA-[a-f0-9-]{36}$/i.test(ref)) target.searchParams.set('ref',ref);
  return NextResponse.redirect(target,303);
}
// Some PayChangu integrations post the return payload. The signed webhook handles backend updates.
export async function POST(req:NextRequest){
  const form=await req.formData().catch(()=>null);
  const ref=String(form?.get('tx_ref')||'');
  const url=new URL('/api/paychangu/callback',process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin);
  if(/^KARMA-[a-f0-9-]{36}$/i.test(ref)) url.searchParams.set('tx_ref',ref);
  return NextResponse.redirect(url,303);
}
