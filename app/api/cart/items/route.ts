import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { sessionUser } from "@/lib/auth";
import { cartLineKey, currentCartLineStock, getCartResponse, getOrCreateCart, validCartMutationOrigin } from "@/lib/cart";

const lineSchema = z.object({
  kind: z.enum(["PRODUCT", "TICKET"]),
  id: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(10),
  size: z.string().trim().max(36).optional(),
  color: z.string().trim().max(50).optional()
});

async function account(request: Request) {
  const user = await sessionUser();
  if (!user) return { response: NextResponse.json({ error: "Login required" }, { status: 401 }) };
  const cart = await getOrCreateCart(user.id);
  return { user, cart };
}

export async function POST(request: Request) {
  if (!validCartMutationOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const resolved = await account(request);
    if ("response" in resolved) return resolved.response;
    const line = lineSchema.parse(await request.json());
    const key = cartLineKey(line);
    const cartId = resolved.cart.id;

    if (line.kind === "TICKET" && (line.size || line.color)) {
      return NextResponse.json({ error: "Tickets do not have size or color options." }, { status: 400 });
    }
    const stock = await currentCartLineStock(line);

    if (stock === null || stock <= 0) {
      return NextResponse.json({ error: "This item is no longer available." }, { status: 409 });
    }

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_lineKey: { cartId, lineKey: key } }
    });
    const quantity = Math.min(10, line.quantity + (existing?.quantity ?? 0));
    if (quantity > stock) {
      return NextResponse.json({ error: "There is not enough stock for that quantity." }, { status: 409 });
    }

    await prisma.cartItem.upsert({
      where: { cartId_lineKey: { cartId, lineKey: key } },
      create: {
        cartId, lineKey: key, kind: line.kind, catalogId: line.id,
        size: line.size ?? null, color: line.color ?? null, quantity
      },
      update: { quantity }
    });
    return NextResponse.json(await getCartResponse(resolved.user.id));
  } catch (error: any) {
    if (error?.name === "ZodError") return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    return NextResponse.json({ error: "Could not update your cart." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!validCartMutationOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const resolved = await account(request);
    if ("response" in resolved) return resolved.response;
    const body = z.object({ lineId: z.string().min(1), quantity: z.number().int().min(1).max(10) }).parse(await request.json());
    const line = await prisma.cartItem.findFirst({ where: { id: body.lineId, cartId: resolved.cart.id } });
    if (!line) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });
    if (body.quantity > line.quantity) {
      const stock = await currentCartLineStock({ kind: line.kind, id: line.catalogId, size: line.size ?? undefined, color: line.color ?? undefined, quantity: body.quantity });
      if (stock === null || body.quantity > stock) return NextResponse.json({ error: "There is not enough stock for that quantity." }, { status: 409 });
    }
    const result = await prisma.cartItem.updateMany({
      where: { id: body.lineId, cartId: resolved.cart.id },
      data: { quantity: body.quantity }
    });
    if (!result.count) return NextResponse.json({ error: "Cart item not found." }, { status: 404 });
    return NextResponse.json(await getCartResponse(resolved.user.id));
  } catch (error: any) {
    if (error?.name === "ZodError") return NextResponse.json({ error: "Invalid cart quantity." }, { status: 400 });
    return NextResponse.json({ error: "Could not update your cart." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  if (!validCartMutationOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const resolved = await account(request);
    if ("response" in resolved) return resolved.response;
    const body = z.object({ lineId: z.string().min(1) }).parse(await request.json());
    await prisma.cartItem.deleteMany({ where: { id: body.lineId, cartId: resolved.cart.id } });
    return NextResponse.json(await getCartResponse(resolved.user.id));
  } catch (error: any) {
    if (error?.name === "ZodError") return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    return NextResponse.json({ error: "Could not update your cart." }, { status: 503 });
  }
}
