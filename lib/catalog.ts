import type {Prisma} from "@prisma/client";
import {unstable_cache} from "next/cache";
import {
  prisma
} from "@/lib/db";

import {
  demoArtists,
  demoArticles,
  demoEvents,
  demoProducts
} from "./demo";

function hasDatabase(): boolean {
  return Boolean(
    process.env.DATABASE_URL
  );
}

function sampleProducts() {
  return demoProducts.map(product => ({
    ...product,

    gallery: [] as string[],
    sizeGuide:"",material:"",care:"",

    variants: [] as {
      id: string;
      size: string;
      color: string;
      stock: number;
      image?: string|null;
      swatch?: string|null;
    }[]
  }));
}

async function loadArtists() {
  if (!hasDatabase()) {
    return demoArtists;
  }

  return prisma.artist.findMany({
    select:{id:true,name:true,slug:true,bio:true,genre:true,city:true,image:true,instagram:true,spotify:true,featured:true,createdAt:true},
    orderBy: [
      { featured: "desc" },
      { createdAt: "desc" }
    ]
  });
}

async function loadArticles() {
  if (!hasDatabase()) {
    return demoArticles;
  }

  return prisma.article.findMany({
    where:{publishedAt:{lte:new Date()}},
    orderBy: [
      { featured: "desc" },
      { publishedAt: "desc" }
    ]
  });
}

export async function events() {
  if (!hasDatabase()) {
    return demoEvents;
  }

  return prisma.event.findMany({
    select:{id:true,slug:true,title:true,summary:true,image:true,venue:true,city:true,date:true,price:true,capacity:true,remaining:true,ticketingMode:true,externalTicketUrl:true,organiser:true,featured:true,createdAt:true},
    orderBy: {
      date: "asc"
    }
  });
}

export type ShopFilters={q?:string;category?:string;size?:string;color?:string;inStock?:boolean;sort?:string};
export async function products(page?:number,size=24,f:ShopFilters={}) {
  const matches=(s:string,q:string)=>s.toLowerCase().includes(q.toLowerCase());
  if(!hasDatabase()){
    const rows=sampleProducts().filter(p=>(!f.q||matches(p.name+' '+p.description,f.q))&&(!f.category||p.category.toLowerCase()===f.category.toLowerCase())&&(!f.inStock||p.stock>0)&&(!f.size&&!f.color||p.variants.some(v=>(!f.size||v.size.toLowerCase()===f.size.toLowerCase())&&(!f.color||v.color.toLowerCase()===f.color.toLowerCase())&&(!f.inStock||v.stock>0))));
    if(f.sort==='low'||f.sort==='high')rows.sort((a,b)=>(a.price-b.price)*(f.sort==='low'?1:-1));return page===undefined?rows:rows.slice((page-1)*size,(page-1)*size+size);
  }
  const eq=(value:string)=>({equals:value,mode:'insensitive' as const});const match=(value:string)=>({contains:value,mode:'insensitive' as const});
  const where:Prisma.ProductWhereInput={AND:[{OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]},...(f.q?[{OR:[{name:match(f.q)},{description:match(f.q)},{variants:{some:{active:true,OR:[{size:match(f.q)},{color:match(f.q)}]}}}]}]:[]),...(f.category?[{category:eq(f.category)}]:[]),...(f.inStock?[{stock:{gt:0}}]:[]),...(f.size||f.color?[{variants:{some:{active:true,...(f.size?{size:eq(f.size)}:{}),...(f.color?{color:eq(f.color)}:{}),...(f.inStock?{stock:{gt:0}}:{})}}}]:f.inStock?[{OR:[{variants:{none:{active:true}}},{variants:{some:{active:true,stock:{gt:0}}}}]}]:[])]};
  const orderBy:Prisma.ProductOrderByWithRelationInput[]=f.sort==='low'?[{price:'asc'},{id:'asc'}]:f.sort==='high'?[{price:'desc'},{id:'asc'}]:[{featured:'desc'},{createdAt:'desc'},{id:'asc'}];
  return prisma.product.findMany({where,...(page===undefined?{}:{skip:(page-1)*size,take:size}),select:{id:true,slug:true,name:true,description:true,image:true,category:true,price:true,stock:true,featured:true,gallery:true,sizeGuide:true,material:true,care:true,createdAt:true,variants:{where:{active:true},select:{id:true,size:true,color:true,stock:true,image:true,swatch:true}}},orderBy});
}
export async function shopOptions(){if(!hasDatabase()){const rows=sampleProducts();return {categories:[...new Set(rows.map(p=>p.category))],sizes:[] as string[],colors:[] as string[]};}const where={OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]};const [c,s,k]=await Promise.all([prisma.product.findMany({where,distinct:['category'],select:{category:true},orderBy:{category:'asc'},take:100}),prisma.productVariant.findMany({where:{active:true,product:where},distinct:['size'],select:{size:true},orderBy:{size:'asc'},take:100}),prisma.productVariant.findMany({where:{active:true,product:where},distinct:['color'],select:{color:true},orderBy:{color:'asc'},take:100})]);return {categories:c.map(x=>x.category),sizes:s.map(x=>x.size),colors:k.map(x=>x.color)};}

async function loadArtist(
  slug: string
) {
  if (!hasDatabase()) {
    return demoArtists.map(a=>({...a,profile:{}})).find(
      item => item.slug === slug
    ) ?? null;
  }

  return prisma.artist.findUnique({
    select:{id:true,name:true,slug:true,bio:true,genre:true,city:true,image:true,instagram:true,spotify:true,profile:true,featured:true,createdAt:true},
    where: {
      slug
    }
  });
}

async function loadArticle(
  slug: string
) {
  if (!hasDatabase()) {
    return demoArticles.find(
      item => item.slug === slug
    ) ?? null;
  }

  return prisma.article.findFirst({
    where: {slug,publishedAt:{lte:new Date()}}
  });
}

export async function event(
  slug: string
) {
  if (!hasDatabase()) {
    return demoEvents.find(
      item => item.slug === slug
    ) ?? null;
  }

  return prisma.event.findUnique({
    select:{id:true,slug:true,title:true,summary:true,image:true,venue:true,city:true,date:true,price:true,capacity:true,remaining:true,ticketingMode:true,externalTicketUrl:true,organiser:true,featured:true,createdAt:true},
    where: {
      slug
    }
  });
}

export async function product(
  slug: string
) {
  if (!hasDatabase()) {
    return sampleProducts().find(
      item => item.slug === slug
    ) ?? null;
  }

  return prisma.product.findFirst({
    where: {slug,OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]},

    select: {
      id:true,slug:true,name:true,description:true,image:true,category:true,price:true,stock:true,featured:true,gallery:true,sizeGuide:true,material:true,care:true,createdAt:true,
      variants:{where:{active:true},select:{id:true,size:true,color:true,stock:true,image:true,swatch:true}}
    }
  });
}

export const artists=unstable_cache(loadArtists,["artists"],{revalidate:120,tags:["artists"]});
export const articles=unstable_cache(loadArticles,["articles"],{revalidate:60,tags:["articles"]});
export const artist=unstable_cache(loadArtist,["artist"],{revalidate:120,tags:["artists"]});
export const article=unstable_cache(loadArticle,["article"],{revalidate:60,tags:["articles"]});
