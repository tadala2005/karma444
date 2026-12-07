import {referralArtist} from "@/lib/creator-referral";
import {commissionAmount} from "@/lib/creator-core";
import {assertAvailable,ReservationUnavailable} from "@/lib/reservations";
import {
  createHash
} from "node:crypto";

import {
  NextResponse
} from "next/server";

import { prisma } from "@/lib/db";
import { sessionUser } from "@/lib/auth";
import { checkoutCartSnapshot, lineKey } from "@/lib/cart";

import {
  allowRequest,
  requestIp
} from "@/lib/limits";

import {
  checkoutSchema,
  errorMessage
} from "@/lib/schemas";

import {
  paymentsEnabled
} from "@/lib/commerce";

import {
  startPayment
} from "@/lib/paychangu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Group = {
  kind: "PRODUCT" | "TICKET";
  id: string;
  quantity: number;
  size?: string;
  color?: string;
};

type OrderLine = {
  kind: "PRODUCT" | "TICKET";
  catalogId: string;
  title: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  size?: string;
  color?: string;
  variantId?: string;
};

function fail(
  message: string,
  status: number
) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}

function validOrigin(req: Request): boolean {
  const expected =
    process.env.NEXT_PUBLIC_APP_URL;

  const origin =
    req.headers.get("origin");

  if (!expected || !origin) {
    return false;
  }

  try {
    return (
      new URL(origin).origin ===
      new URL(expected).origin
    );
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const started = performance.now();
  if (!paymentsEnabled()) {
    return fail(
      "Online payment is not available yet.",
      503
    );
  }

  if (!validOrigin(req)) {
    return fail(
      "Invalid checkout origin.",
      403
    );
  }

  if (
    !(await allowRequest(
      requestIp(req),
      "checkout",
      10,
      10 * 60_000
    ))
  ) {
    return fail(
      "Too many checkout attempts.",
      429
    );
  }

  try {
    const { items, customer, attemptId } =
      checkoutSchema.parse(
        await req.json()
      );

    const grouped =
      new Map<string, Group>();

    for (const item of items) {
      const key = lineKey(item);

      const previous = grouped.get(key);

      grouped.set(key, {
        ...item,

        quantity:
          item.quantity +
          (previous?.quantity || 0)
      });
    }

    const combined = [
      ...grouped.values()
    ];

    if (
      combined.some(
        item => item.quantity > 10
      )
    ) {
      return fail(
        "Maximum 10 units per size and color.",
        400
      );
    }

    const reference = `KARMA-${attemptId}`;
    const requestHash = createHash("sha256").update(JSON.stringify({customer, items: combined})).digest("hex");
    const [existing,user] = await Promise.all([
      prisma.order.findUnique({where:{reference},select:{requestHash:true,paymentLink:true,status:true,userId:true,cartId:true,reservationExpiresAt:true}}),
      sessionUser()
    ]);
    if(existing){
      if(existing.requestHash!==requestHash || existing.userId!==(user?.id??null) || (!user && (!existing.cartId || existing.cartId!==(await checkoutCartSnapshot(user)).id))) return fail("Invalid checkout attempt.",409);
      if(existing.status==="PENDING" && existing.paymentLink && (!existing.reservationExpiresAt || existing.reservationExpiresAt>new Date())) return NextResponse.json({reference,checkoutUrl:existing.paymentLink},{headers:{"Cache-Control":"no-store"}});
      return fail("This payment attempt already exists. Check your order status before paying again.",409);
    }
    const productIds = [...new Set(combined.filter(x=>x.kind==="PRODUCT").map(x=>x.id))];
    const eventIds = [...new Set(combined.filter(x=>x.kind==="TICKET").map(x=>x.id))];
    const [products, events, bag] = await Promise.all([
      productIds.length ? prisma.product.findMany({where:{id:{in:productIds}},select:{id:true,name:true,category:true,price:true,stock:true,variants:{where:{active:true},select:{id:true,size:true,color:true,stock:true}}}}) : [],
      eventIds.length ? prisma.event.findMany({where:{id:{in:eventIds}},select:{id:true,title:true,date:true,price:true,remaining:true}}) : [],
      checkoutCartSnapshot(user)
    ]);
    const productMap = new Map(products.map(p=>[p.id,p]));
    const eventMap = new Map(events.map(e=>[e.id,e]));
    const lineItems: OrderLine[] = [];

    for (const item of combined) {
      if (item.kind === "PRODUCT") {
        const product = productMap.get(item.id);

        if (!product) {
          return fail(
            "A product is unavailable.",
            400
          );
        }

        if (
          !Number.isSafeInteger(
            product.price
          ) ||
          product.price <= 0
        ) {
          return fail(
            "This product cannot be purchased.",
            400
          );
        }

        if (product.variants.length > 0) {
          const selected =
            product.variants.find(
              variant =>
                variant.size
                  .trim()
                  .toLowerCase() ===
                  item.size
                    ?.trim()
                    .toLowerCase() &&
                variant.color
                  .trim()
                  .toLowerCase() ===
                  item.color
                    ?.trim()
                    .toLowerCase()
            );

          if (!selected) {
            return fail(
              `Choose a valid size and color for ${product.name}.`,
              400
            );
          }

          if (
            selected.stock <
            item.quantity
          ) {
            return fail(
              `Insufficient stock: ${product.name} / ${selected.size} / ${selected.color}.`,
              409
            );
          }

          lineItems.push({
            kind: "PRODUCT",
            catalogId: product.id,
            title: product.name,
            unitPrice: product.price,
            quantity: item.quantity,
            subtotal:
              product.price *
              item.quantity,
            size: selected.size,
            color: selected.color,
            variantId: selected.id
          });

        } else {
          const headwear =
            /skull|headwear/i.test(
              `${product.name} ${product.category}`
            );

          if (headwear) {
            return fail(
              `${product.name} needs size/color configuration.`,
              400
            );
          }

          if (
            item.size ||
            item.color
          ) {
            return fail(
              "This product has no selectable variants.",
              400
            );
          }

          if (
            product.stock <
            item.quantity
          ) {
            return fail(
              `Insufficient stock: ${product.name}.`,
              409
            );
          }

          lineItems.push({
            kind: "PRODUCT",
            catalogId: product.id,
            title: product.name,
            unitPrice: product.price,
            quantity: item.quantity,
            subtotal:
              product.price *
              item.quantity
          });
        }

      } else {
        if (
          item.size ||
          item.color
        ) {
          return fail(
            "Event tickets do not use size or color.",
            400
          );
        }

        const event = eventMap.get(item.id);

        if (!event) {
          return fail(
            "Event not found.",
            400
          );
        }

        if (
          event.date <= new Date()
        ) {
          return fail(
            "Ticket sales have ended.",
            400
          );
        }

        if (event.price <= 0) {
          return fail(
            "Free events use RSVP registration.",
            400
          );
        }

        if (
          event.remaining <
          item.quantity
        ) {
          return fail(
            "Insufficient tickets.",
            409
          );
        }

        lineItems.push({
          kind: "TICKET",
          catalogId: event.id,
          title: event.title,
          unitPrice: event.price,
          quantity: item.quantity,
          subtotal:
            event.price *
            item.quantity
        });
      }
    }

    // Recheck combined quantity across
    // all variants of the same product
    // or tickets for the same event.
    const totals = new Map<
      string,
      {
        kind: "PRODUCT" | "TICKET";
        id: string;
        quantity: number;
      }
    >();

    for (const line of lineItems) {
      const key = [
        line.kind,
        line.catalogId
      ].join(":");

      const previous = totals.get(key);

      totals.set(key, {
        kind: line.kind,
        id: line.catalogId,

        quantity:
          line.quantity +
          (previous?.quantity || 0)
      });
    }

    for (const entry of totals.values()) {
      const available = entry.kind === "PRODUCT" ? productMap.get(entry.id)?.stock : eventMap.get(entry.id)?.remaining;

      if (
        available === undefined ||
        available < entry.quantity
      ) {
        return fail(
          "Combined quantity exceeds availability.",
          409
        );
      }
    }

    const total = lineItems.reduce(
      (sum, line) =>
        sum + line.subtotal,
      0
    );

    if (
      !Number.isSafeInteger(total) ||
      total <= 0 ||
      total > 2147483647
    ) {
      return fail(
        "Invalid order total.",
        400
      );
    }

    const physical = lineItems.some(
      line => line.kind === "PRODUCT"
    );

    const sameBag=bag.items.length===combined.length && combined.every(line=>bag.items.some(item=>lineKey(item)===lineKey(line)&&item.quantity===line.quantity));

    if (!sameBag || !bag.revision) return fail("Your bag changed. Refresh your bag before checking out.", 409);

    // Guest checkout:
    // userId may legitimately be null.
    const referredBy = await referralArtist();
    const order =
      await prisma.$transaction(async tx=>{
        const active=await tx.order.findFirst({where:{cartId:bag.id,status:"PENDING",reservationExpiresAt:{gt:new Date()}},select:{id:true}});
        if(active)throw new ReservationUnavailable("An active payment attempt exists");
        const catalogue = await assertAvailable(tx,lineItems,undefined,true);
        // Historical attribution is server-derived, captured with the stock check.
        const attributed = lineItems.map(line => {
          const record = (line.kind === "PRODUCT" ? catalogue.products : catalogue.events).find(x => x.id === line.catalogId);
          if (!record?.creatorId || !record.creator) return line;
          const rate = record.commissionBps;
          return {...line, creatorId:record.creatorId, creatorNameSnapshot:record.creator.name,
            commissionBpsSnapshot:rate, commissionAmountSnapshot:rate === null ? null : commissionAmount(line.subtotal, rate)};
        });
        const referral = referredBy ? await tx.artist.findUnique({where:{id:referredBy},select:{id:true}}) : null;
        return tx.order.create({
        data: {
          reference,
          referralArtistId:referral?.id ?? null,
          requestHash,
          reservationExpiresAt:new Date(Date.now()+15*60_000),
          userId: user?.id ?? null,
          cartId: sameBag ? bag.id : null,
          cartRevision: sameBag ? bag.revision : null,

          name: customer.name,
          email: customer.email,
          phone: customer.phone,

          address: physical
            ? customer.address
            : "",

          city: physical
            ? customer.city
            : "",

          deliveryMethod: physical
            ? customer.deliveryMethod
            : "NONE",

          deliveryOther:
            physical &&
            customer.deliveryMethod === "OTHER"
              ? customer.deliveryOther
              : null,

          deliveryNotes:
            physical &&
            customer.deliveryNotes
              ? customer.deliveryNotes
              : null,

          deliveryTermsAccepted:
            physical
              ? customer.deliveryTermsAccepted
              : false,

          total,

          items: {
            create: attributed
          }
        }
      });

      },{isolationLevel:"Serializable",timeout:10000});

    const databaseMs = performance.now()-started;
    let providerMs = 0;
    let checkoutUrl: string;

    try {
      const providerStart = performance.now();
      checkoutUrl = await startPayment({
        reference,
        amount: total,
        name: customer.name,
        email: customer.email
      });
      providerMs = performance.now()-providerStart;

    } catch (caught) {
      console.error(
        "[KARMA] Payment initialization failed:",
        caught
      );

      // A network timeout is ambiguous: keep the order pending for verification.
      // Never initiate another session for the same attempt.

      return fail(
        "Payment could not be confirmed. Check order status before trying again.",
        502
      );
    }

    // If this update fails, leave the
    // order pending for later reconciliation.
    // Do not falsely mark an initialized
    // payment session as failed.
    try {
      await prisma.order.update({
        where: {
          id: order.id
        },
        data: {
          paymentLink: checkoutUrl
        }
      });

    } catch (caught) {
      console.error(
        "[KARMA] Payment link persistence failed:",
        caught
      );

      return fail(
        "Checkout could not be completed. Contact support before attempting another payment.",
        503
      );
    }

    return NextResponse.json(
      {
        reference,
        checkoutUrl
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          "Server-Timing": `prepare;dur=${databaseMs.toFixed(1)}, provider;dur=${providerMs.toFixed(1)}, total;dur=${(performance.now()-started).toFixed(1)}`
        }
      }
    );

  } catch (caught) {
    if(caught instanceof ReservationUnavailable)return fail("Some items are temporarily unavailable. Refresh your bag.",409);
    if(typeof caught==="object"&&caught!==null&&"code" in caught&&caught.code==="P2034")return fail("Stock changed. Retry checkout.",409);
    if (
      caught instanceof Error &&
      caught.name === "ZodError"
    ) {
      return fail(
        errorMessage(caught),
        400
      );
    }

    if (typeof caught === "object" && caught !== null && "code" in caught && caught.code === "P2002") return fail("Checkout already started. Retry to retrieve the existing payment link.",409);
    console.error(
      "[KARMA] Checkout failed:",
      caught
    );

    return fail(
      "Checkout is temporarily unavailable.",
      503
    );
  }
}
