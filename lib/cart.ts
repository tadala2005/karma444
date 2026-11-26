import { prisma } from "@/lib/db";

export type CartKind = "PRODUCT" | "TICKET";

export type CartLineInput = {
  kind: CartKind;
  id: string;
  quantity: number;
  size?: string;
  color?: string;
};

export function validCartMutationOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || request.headers.get("sec-fetch-site") === "cross-site") return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function cartLineKey(line: CartLineInput): string {
  return JSON.stringify([
    line.kind,
    line.id,
    line.size?.trim().toLowerCase() || "",
    line.color?.trim().toLowerCase() || ""
  ]);
}

export async function getOrCreateCart(userId: string) {
  return prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId }
  });
}

export async function currentCartLineStock(line: CartLineInput): Promise<number | null> {
  if (line.kind === "PRODUCT") {
    const product = await prisma.product.findUnique({
      where: { id: line.id },
      include: { variants: { where: { active: true } } }
    });
    if (!product || product.price <= 0) return null;
    if (/skull|headwear/i.test(`${product.name} ${product.category}`) && !product.variants.length) return null;
    if (product.variants.length) {
      const variant = product.variants.find(entry =>
        entry.size.trim().toLowerCase() === line.size?.trim().toLowerCase() &&
        entry.color.trim().toLowerCase() === line.color?.trim().toLowerCase()
      );
      return variant?.stock ?? null;
    }
    return line.size || line.color ? null : product.stock;
  }
  if (line.size || line.color) return null;
  const event = await prisma.event.findUnique({ where: { id: line.id } });
  return event && event.price > 0 && event.date > new Date() ? event.remaining : null;
}

export async function getCartResponse(userId: string) {
  const cart = await getOrCreateCart(userId);
  const lines = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { updatedAt: "desc" }
  });

  const items = await Promise.all(lines.map(async line => {
    if (line.kind === "PRODUCT") {
      const product = await prisma.product.findUnique({
        where: { id: line.catalogId },
        include: { variants: { where: { active: true } } }
      });

      const variant = line.size || line.color
        ? product?.variants.find(entry =>
            entry.size.trim().toLowerCase() === line.size?.trim().toLowerCase() &&
            entry.color.trim().toLowerCase() === line.color?.trim().toLowerCase()
          )
        : undefined;

      const variantsValid = product
        ? product.variants.length === 0
          ? !line.size && !line.color
          : Boolean(variant)
        : false;

      return {
        lineId: line.id,
        id: line.catalogId,
        kind: line.kind,
        size: line.size,
        color: line.color,
        quantity: line.quantity,
        slug: product?.slug ?? "",
        title: product?.name ?? "Unavailable product",
        image: product?.image ?? "",
        unitPrice: product?.price ?? 0,
        availableStock: variantsValid
          ? (variant?.stock ?? product?.stock ?? 0)
          : 0,
        unavailable: !product || product.price <= 0 || !variantsValid || (variant?.stock ?? product?.stock ?? 0) < line.quantity
      };
    }

    const event = await prisma.event.findUnique({
      where: { id: line.catalogId }
    });
    const available = Boolean(event && event.price > 0 && event.date > new Date());

    return {
      lineId: line.id,
      id: line.catalogId,
      kind: line.kind,
      size: line.size,
      color: line.color,
      quantity: line.quantity,
      slug: event?.slug ?? "",
      title: event?.title ?? "Unavailable event",
      image: event?.image ?? "",
      unitPrice: event?.price ?? 0,
      availableStock: available ? event?.remaining ?? 0 : 0,
      unavailable: !available || (event?.remaining ?? 0) < line.quantity
    };
  }));

  return { items };
}

export async function mergeGuestCart(
  userId: string,
  migrationId: string,
  items: CartLineInput[]
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await prisma.$transaction(async tx => {
    const cart = await tx.cart.upsert({
      where: { userId },
      update: {},
      create: { userId }
    });

    const previousImport = await tx.cartImport.findUnique({
      where: { userId_migrationId: { userId, migrationId } }
    });
    if (previousImport) return;

    const grouped = new Map<string, CartLineInput>();
    for (const item of items) {
      const key = cartLineKey(item);
      const prior = grouped.get(key);
      grouped.set(key, {
        ...item,
        quantity: Math.min(10, item.quantity + (prior?.quantity ?? 0))
      });
    }

    for (const [lineKey, item] of grouped) {
      const existing = await tx.cartItem.findUnique({
        where: { cartId_lineKey: { cartId: cart.id, lineKey } }
      });
      const quantity = Math.min(10, item.quantity + (existing?.quantity ?? 0));
      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity, size: item.size ?? null, color: item.color ?? null }
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            lineKey,
            kind: item.kind,
            catalogId: item.id,
            size: item.size ?? null,
            color: item.color ?? null,
            quantity
          }
        });
      }
    }

    await tx.cartImport.create({ data: { userId, migrationId } });
      }, { isolationLevel: "Serializable" });
      return;
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;
      if ((code === "P2002" || code === "P2034") && attempt < 2) continue;
      throw error;
    }
  }
}
