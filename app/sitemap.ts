import type {MetadataRoute} from 'next';
import {artists,articles,events,products} from '@/lib/catalog';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const base=process.env.NEXT_PUBLIC_APP_URL;if(!base||!process.env.DATABASE_URL)return [];const [a,b,c,d]=await Promise.all([artists(),articles(),events(),products()]);const paths=['','/discover','/artists','/culture','/events','/shop','/studio','/privacy',...a.map(x=>'/artists/'+x.slug),...b.map(x=>'/culture/'+x.slug),...c.map(x=>'/events/'+x.slug),...d.map(x=>'/shop/'+x.slug)];return paths.map(path=>({url:new URL(path||'/',base).toString()}));}
