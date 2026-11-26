import { NextResponse } from "next/server";
import { sessionUser } from "@/lib/auth";
import { getCartResponse } from "@/lib/cart";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await sessionUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  try {
    return NextResponse.json(await getCartResponse(user.id), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    return NextResponse.json({ error: "Could not load your cart" }, { status: 503 });
  }
}
