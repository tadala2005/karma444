import { NextResponse } from "next/server";
import { z } from "zod";
import { sessionUser } from "@/lib/auth";
import { getCartResponse, mergeGuestCart, validCartMutationOrigin } from "@/lib/cart";

const schema = z.object({
  migrationId: z.string().uuid(),
  items: z.array(z.object({
    kind: z.enum(["PRODUCT", "TICKET"]),
    id: z.string().min(1).max(100),
    quantity: z.number().int().min(1).max(10),
    size: z.string().trim().max(36).optional(),
    color: z.string().trim().max(50).optional()
  })).max(1000)
});

export async function POST(request: Request) {
  if (!validCartMutationOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const user = await sessionUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  try {
    const body = schema.parse(await request.json());
    await mergeGuestCart(user.id, body.migrationId, body.items);
    return NextResponse.json(await getCartResponse(user.id), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return NextResponse.json({ error: "Cart data is invalid. Review your cart and try again." }, { status: 400 });
    }
    // A repeated idempotency key may race with the original request. The
    // transaction rolls back on the unique constraint; returning the cart is safe.
    if (error?.code === "P2002") {
      try {
        return NextResponse.json(await getCartResponse(user.id), {
          headers: { "Cache-Control": "no-store" }
        });
      } catch { /* handled below */ }
    }
    return NextResponse.json({ error: "Could not move your cart. Your saved cart is still in this browser; please retry." }, { status: 503 });
  }
}
