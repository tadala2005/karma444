"use client";
import { useState } from 'react';
import { useCart } from './cart-store';
export function LogoutButton(){const [error,setError]=useState('');return <div><button className="btn outline" onClick={async()=>{try{const r=await fetch('/api/auth/logout',{method:'POST'});if(!r.ok)throw new Error();useCart.getState().reset();window.location.assign('/');}catch{setError('Sign out failed. Please retry.');}}}>SIGN OUT</button>{error&&<p role="alert">{error}</p>}</div>}
