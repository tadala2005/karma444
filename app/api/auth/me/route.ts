import {NextResponse} from 'next/server';import {sessionUser} from '@/lib/auth';
export async function GET(){const u=await sessionUser();return NextResponse.json({user:u?{id:u.id,name:u.name,email:u.email,role:u.role}:null},{headers:{'Cache-Control':'no-store'}});}
