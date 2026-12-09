import {assertAvailable,ReservationUnavailable} from "./reservations";
import {enqueueMail} from "./mail";
import {issueTickets} from "./tickets";
import {
  validWebhookSignature as checkWebhook,
  paymentMatchesOrder,
  isSuccessfulPayment,
  isFailedPayment
} from "./paychangu-core";

import {
  prisma
} from "./db";
import { clearPurchasedCart } from "./cart";

import {
  paymentMode
} from "./commerce";

const API = "https://api.paychangu.com";

// PayChangu documents both sandbox and test labels for non-live checkout.
function normalizeMode(value: unknown): string {
  const mode=String(value).toLowerCase();
  return mode==="sandbox"?"test":mode;
}

export class PaymentError extends Error {}

class OutOfStock extends Error {}

function secretKey(): string {
  const key =
    process.env.PAYCHANGU_SECRET_KEY?.trim();

  if (!key) {
    throw new PaymentError(
      "Payment provider is not configured."
    );
  }

  return key;
}

async function apiRequest(
  path: string,
  method: "GET" | "POST",
  body?: unknown
) {
  const response = await fetch(
    `${API}${path}`,
    {
      method,

      headers: {
        Authorization:
          `Bearer ${secretKey()}`,

        Accept: "application/json",
        "Content-Type": "application/json"
      },

      body: body
        ? JSON.stringify(body)
        : undefined,

      cache: "no-store",

      signal: AbortSignal.timeout(10000)
    }
  );

  let result: any;

  try {
    result = await response.json();
  } catch {
    throw new PaymentError(
      `Invalid payment provider response (HTTP ${response.status}).`
    );
  }

  if (
    !response.ok ||
    result?.status !== "success"
  ) {
    throw new PaymentError(
      `Payment provider request failed (HTTP ${response.status}).`
    );
  }

  return result;
}

export async function startPayment(args: {
  reference: string;
  amount: number;
  email: string;
  name: string;
}): Promise<string> {
  const mode = paymentMode();

  if (mode === "disabled") {
    throw new PaymentError(
      "Online payments are disabled."
    );
  }

  if (
    !Number.isSafeInteger(args.amount) ||
    args.amount <= 0
  ) {
    throw new PaymentError(
      "Invalid payment amount."
    );
  }

  const baseUrl =
    new URL(process.env.NEXT_PUBLIC_APP_URL!).origin;

  const names = args.name
    .trim()
    .split(/\s+/);

  const data = await apiRequest(
    "/payment",
    "POST",
    {
      tx_ref: args.reference,
      amount: String(args.amount),
      currency: "MWK",
      email: args.email,

      first_name: names[0],
      last_name:
        names.slice(1).join(" "),

      callback_url:
        `${baseUrl}/api/paychangu/callback`,

      return_url:
        `${baseUrl}/order?ref=${encodeURIComponent(
          args.reference
        )}`,

      customization: {
        title: "Karma Curated",
        description:
          "Merchandise and event tickets"
      },

      meta: {
        order_reference: args.reference
      }
    }
  );

  const returnedMode =
    data?.data?.data?.mode;

  if (
    returnedMode &&
    normalizeMode(returnedMode) !== mode
  ) {
    throw new PaymentError(
      "Payment environment mismatch."
    );
  }

  const checkoutUrl =
    data?.data?.checkout_url;

  if (
    typeof checkoutUrl !== "string"
  ) {
    throw new PaymentError(
      "Checkout URL missing."
    );
  }

  let url: URL;

  try {
    url = new URL(checkoutUrl);
  } catch {
    throw new PaymentError(
      "Invalid checkout URL."
    );
  }

  if (
    url.protocol !== "https:" ||
    !(
      url.hostname === "paychangu.com" ||
      url.hostname.endsWith(".paychangu.com")
    )
  ) {
    throw new PaymentError(
      "Unexpected checkout destination."
    );
  }

  return url.toString();
}

export type Verification = {
  status: string;
  tx_ref: string;
  amount: number;
  currency: string;
  mode: string;
  reference?: string;
};

export async function verifyProviderPayment(
  reference: string
): Promise<Verification> {
  if (
    !/^KARMA-[a-f0-9-]{36}$/i.test(reference)
  ) {
    throw new PaymentError(
      "Invalid order reference."
    );
  }

  const result = await apiRequest(
    `/verify-payment/${encodeURIComponent(
      reference
    )}`,
    "GET"
  );

  const data = result?.data;

  if (
    !data ||
    typeof data.tx_ref !== "string"
  ) {
    throw new PaymentError(
      "Malformed verification response."
    );
  }

  const expectedMode =
    process.env.PAYCHANGU_MODE;
  if(expectedMode==="test" && process.env.KARMA_ALLOW_TEST_PAYMENTS!=="true")throw new PaymentError("Sandbox payments are not enabled for this database.");

  if (
    expectedMode !== "test" &&
    expectedMode !== "live"
  ) {
    throw new PaymentError(
      "Payment environment not configured."
    );
  }

  if (
    normalizeMode(data.mode) !== expectedMode
  ) {
    throw new PaymentError(
      "Payment environment mismatch."
    );
  }

  return {
    status:
      String(data.status).toLowerCase(),

    tx_ref:
      data.tx_ref,

    amount:
      Number(data.amount),

    currency:
      String(data.currency),

    mode:
      normalizeMode(data.mode),

    reference:
      typeof data.reference === "string"
        ? data.reference
        : undefined
  };
}

export function validWebhookSignature(
  raw: string,
  received: string | null
): boolean {
  return checkWebhook(
    raw,
    received,
    process.env.PAYCHANGU_WEBHOOK_SECRET
  );
}

function isTransactionConflict(
  error: unknown
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2034"
  );
}

export async function reconcileOrder(
  reference: string, review=false
) {
  const existing =
    await prisma.order.findUnique({
      where: {
        reference
      },
      include: {
        items: true
      }
    });

  if (!existing) {
    throw new PaymentError(
      "Order not found."
    );
  }

  const eligible = review ? ["PENDING","FAILED","PAID_REVIEW"] : ["PENDING","FAILED"];
  if (
    !eligible.includes(
      existing.status
    )
  ) {
    return existing;
  }

  const payment =
    await verifyProviderPayment(reference);

  await prisma.paymentCheck.create({data:{orderId:existing.id,reference:payment.tx_ref,providerStatus:payment.status,amount:Number.isSafeInteger(payment.amount)&&Math.abs(payment.amount)<=2147483647?payment.amount:null,currency:payment.currency,providerReference:payment.reference}});

  if (
    payment.tx_ref !==
    existing.reference
  ) {
    throw new PaymentError(
      "Transaction reference mismatch."
    );
  }

  if (
    isSuccessfulPayment(payment.status)
  ) {
    // A successful payment must always
    // match the correct reference,
    // amount and currency.
    if (
      payment.currency !== "MWK" ||
      !Number.isSafeInteger(
        payment.amount
      )
    ) {
      throw new PaymentError(
        "Payment currency or amount invalid."
      );
    }

    // Any positive amount different from the total requires human review.
    if (
      payment.amount > 0 && payment.amount !== existing.total
    ) {
      await prisma.order.updateMany({
        where: {
          reference,
          status: {
            in: [
              "PENDING",
              "FAILED"
            ]
          }
        },

        data: {
          status: "PAID_REVIEW",
          providerRef:
            payment.reference || null
        }
      });

      return prisma.order.findUniqueOrThrow({
        where: {
          reference
        }
      });
    }

    if (
      !paymentMatchesOrder(
        payment,
        existing.reference,
        existing.total
      )
    ) {
      throw new PaymentError(
        "Payment does not match the order."
      );
    }

    for (
      let attempt = 0;
      attempt < 3;
      attempt++
    ) {
      try {
        return await prisma.$transaction(
          async tx => {
            const current =
              await tx.order.findUnique({
                where: {
                  reference
                },
                include: {
                  items: true
                }
              });

            if (!current) {
              throw new PaymentError(
                "Order unavailable."
              );
            }

            // Idempotent reconciliation:
            // an already completed order
            // must not deduct stock again.
            if (
              !eligible.includes(current.status)
            ) {
              return current;
            }

            if(current.status==="PAID_REVIEW" && await tx.refundCase.count({where:{orderId:current.id,status:"REQUESTED"}}))return current;
            try{const available=await assertAvailable(tx,current.items,current.reference);if(review&&current.status==="PAID_REVIEW"&&(available.events.some(e=>e.date<=new Date())||available.products.some(p=>p.releaseAt&&p.releaseAt>new Date())))throw new OutOfStock("Sale no longer open");}catch(e){if(e instanceof ReservationUnavailable)throw new OutOfStock("Stock held by another customer");throw e;}
            await tx.$queryRaw`SELECT set_config('karma.stock_reason', 'SALE', true)`;
            for (
              const item of current.items
            ) {
              if (
                item.kind === "PRODUCT" &&
                item.variantId
              ) {
                const variant =
                  await tx.productVariant.updateMany({
                    where: {
                      id: item.variantId,
                      productId:
                        item.catalogId,
                      active: true,

                      stock: {
                        gte: item.quantity
                      }
                    },

                    data: {
                      stock: {
                        decrement:
                          item.quantity
                      }
                    }
                  });

                if (
                  variant.count !== 1
                ) {
                  throw new OutOfStock(
                    "Variant sold out."
                  );
                }
              }

              if (
                item.kind === "PRODUCT"
              ) {
                const product =
                  await tx.product.updateMany({
                    where: {
                      id: item.catalogId,

                      stock: {
                        gte: item.quantity
                      }
                    },

                    data: {
                      stock: {
                        decrement:
                          item.quantity
                      }
                    }
                  });

                if (
                  product.count !== 1
                ) {
                  throw new OutOfStock(
                    "Product stock exhausted."
                  );
                }

              } else {
                const event =
                  await tx.event.updateMany({
                    where: {
                      id: item.catalogId,

                      remaining: {
                        gte: item.quantity
                      }
                    },

                    data: {
                      remaining: {
                        decrement:
                          item.quantity
                      }
                    }
                  });

                if (
                  event.count !== 1
                ) {
                  throw new OutOfStock(
                    "Event capacity exhausted."
                  );
                }
              }
            }

            const tickets=await issueTickets(tx,current);
            await enqueueMail(tx,`receipt-${current.id}`,current.email,"Karma Curated payment confirmed",`Order ${current.reference} — MWK ${current.total}.\n${current.items.map(i=>`${i.title} × ${i.quantity}: MWK ${i.subtotal}`).join("\n")}\n${current.discountAmount?`Discount: MWK ${current.discountAmount}.\n`:""}${current.shippingFee!==null?`Delivery included: MWK ${current.shippingFee}.\n`:""}${tickets.length?`Your ${tickets.length} ticket(s) are ready. Open your private order page to view the QR codes.`:"We will contact you about fulfilment."}\nOrder: ${new URL(`/order?ref=${encodeURIComponent(current.reference)}`,process.env.NEXT_PUBLIC_APP_URL!).href}\nGuest access: ${new URL("/order/lookup",process.env.NEXT_PUBLIC_APP_URL!).href}`);
            await clearPurchasedCart(tx,current.cartId,current.cartRevision);
            return tx.order.update({
              where: {
                reference
              },

              data: {
                status: "PAID",
                paidAt:new Date(),
                providerRef:
                  payment.reference || null
              }
            });
          },

          {
            isolationLevel:
              "Serializable",

            timeout: 15000
          }
        );

      } catch (error) {
        if (
          error instanceof OutOfStock
        ) {
          // No inventory deduction is
          // committed when the transaction
          // throws. Preserve the paid
          // order for manual resolution.
          await prisma.order.updateMany({
            where: {
              reference,
              status: {
                in: [
                  "PENDING",
                  "FAILED"
                ]
              }
            },

            data: {
              status: "PAID_REVIEW",
              providerRef:
                payment.reference || null
            }
          });

          return prisma.order.findUniqueOrThrow({
            where: {
              reference
            }
          });
        }

        if (
          isTransactionConflict(error) &&
          attempt < 2
        ) {
          continue;
        }

        throw error;
      }
    }
  }

  if (
    isFailedPayment(payment.status)
  ) {
    await prisma.order.updateMany({
      where: {
        reference,
        status: "PENDING"
      },

      data: {
        status: "FAILED"
      }
    });

    return prisma.order.findUniqueOrThrow({
      where: {
        reference
      }
    });
  }

  // Pending or unknown status:
  // Never assume successful payment.
  return existing;
}
