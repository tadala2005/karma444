import {prisma} from "@/lib/db";
export async function creatorCollection(id: string) {
  if (!process.env.DATABASE_URL || id.startsWith("demo-")) return {merchandise: [], appearances: []};
  const [merchandise, appearances] = await Promise.all([
    prisma.product.findMany({where:{creatorId:id,OR:[{releaseAt:null},{releaseAt:{lte:new Date()}}]},select:{id:true,slug:true,name:true,image:true,price:true,stock:true,category:true,variants:{where:{active:true},select:{id:true,size:true,color:true,stock:true,image:true,swatch:true}}},orderBy:[{featured:"desc"},{createdAt:"desc"}],take:24}),
    prisma.event.findMany({where:{creatorId:id,date:{gt:new Date()}},select:{slug:true,title:true,image:true,date:true,city:true,venue:true,price:true,ticketingMode:true},orderBy:{date:"asc"},take:12})
  ]);
  return {merchandise,appearances};
}
export async function listingCreator(kind: "PRODUCT" | "TICKET", id: string) {
  if (!process.env.DATABASE_URL || id.startsWith("demo-")) return null;
  const select = {creator:{select:{name:true,slug:true}}} as const;
  const item = kind === "PRODUCT" ? await prisma.product.findUnique({where:{id},select}) : await prisma.event.findUnique({where:{id},select});
  return item?.creator ?? null;
}
