import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { clearSession } from '@/lib/auth';
import { sameOrigin } from '@/lib/origin';
export async function POST(req:Request){if(!sameOrigin(req))return NextResponse.json({error:'Invalid origin.'},{status:403});await clearSession();(await cookies()).delete('karma_bag');(await cookies()).delete('karma_order_access');return NextResponse.json({ok:true});}
