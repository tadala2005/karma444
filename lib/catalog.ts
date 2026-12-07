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

    variants: [] as {
      id: string;
      size: string;
      color: string;
      stock: number;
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
    select:{id:true,slug:true,title:true,summary:true,image:true,venue:true,city:true,date:true,price:true,capacity:true,remaining:true,featured:true,createdAt:true},
    orderBy: {
      date: "asc"
    }
  });
}

export async function products() {
  if (!hasDatabase()) {
    return sampleProducts();
  }

  return prisma.product.findMany({
    select: {
      id:true,slug:true,name:true,description:true,image:true,category:true,price:true,stock:true,featured:true,gallery:true,createdAt:true,
      variants:{where:{active:true}}
    },

    orderBy: [
      { featured: "desc" },
      { createdAt: "desc" }
    ]
  });
}

async function loadArtist(
  slug: string
) {
  if (!hasDatabase()) {
    return demoArtists.find(
      item => item.slug === slug
    ) ?? null;
  }

  return prisma.artist.findUnique({
    select:{id:true,name:true,slug:true,bio:true,genre:true,city:true,image:true,instagram:true,spotify:true,featured:true,createdAt:true},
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
    select:{id:true,slug:true,title:true,summary:true,image:true,venue:true,city:true,date:true,price:true,capacity:true,remaining:true,featured:true,createdAt:true},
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

  return prisma.product.findUnique({
    where: {
      slug
    },

    select: {
      id:true,slug:true,name:true,description:true,image:true,category:true,price:true,stock:true,featured:true,gallery:true,createdAt:true,
      variants:{where:{active:true}}
    }
  });
}

export const artists=unstable_cache(loadArtists,["artists"],{revalidate:120,tags:["artists"]});
export const articles=unstable_cache(loadArticles,["articles"],{revalidate:60,tags:["articles"]});
export const artist=unstable_cache(loadArtist,["artist"],{revalidate:120,tags:["artists"]});
export const article=unstable_cache(loadArticle,["article"],{revalidate:60,tags:["articles"]});
