'use client';
import {useRouter} from 'next/navigation';
import {useCart} from './cart-store';
export function LogoutButton(){const router=useRouter();return <button className="btn outline" onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});useCart.getState().setGuest();router.push('/');router.refresh()}}>SIGN OUT</button>}
