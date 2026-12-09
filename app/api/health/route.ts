import {
  NextResponse
} from "next/server";

import {
  prisma
} from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await Promise.all([
      prisma.user.findFirst({
        select: {
          id: true, googleSub: true, emailVerifiedAt: true, totpSecret:true
        }
      }),
      prisma.analyticsDaily.findFirst({select:{day:true}}),
      prisma.cart.findFirst({select:{id:true,revision:true}}),
      prisma.adminAudit.findFirst({select:{id:true}}),
      prisma.artist.findFirst({select:{id:true,ownerUserId:true}}),
      prisma.event.findFirst({select:{id:true,creatorId:true,commissionBps:true,ticketingMode:true,externalTicketUrl:true,organiser:true}}),
      prisma.orderItem.findFirst({select:{id:true,creatorId:true,commissionAmountSnapshot:true}}),
      prisma.ticket.findFirst({select:{id:true}}),
      prisma.emailJob.findFirst({select:{id:true}}),
      prisma.rsvpRequest.findFirst({select:{id:true}}),

      prisma.product.findFirst({
        select: {
          id: true,
          gallery: true, creatorId:true, commissionBps:true
        }
      }),

      prisma.siteAsset.findFirst({
        select: {
          key: true
        }
      }),

      prisma.productVariant.findFirst({
        select: {
          id: true
        }
      }),

      prisma.order.findFirst({
        select: {
          id: true,
          deliveryMethod: true, dispatchCourier:true, trackingReference:true, deliveryQuote:true, shippingFee:true, fulfilmentUpdatedAt:true, referralArtistId:true,
          deliveryTermsAccepted: true, requestHash:true, reservationExpiresAt:true, cartId:true, cartRevision:true, lastPaymentCheckAt:true
        }
      })
    ]);

    const ready=process.env.NODE_ENV!=='production'||Boolean(process.env.UPSTASH_REDIS_REST_URL&&process.env.UPSTASH_REDIS_REST_TOKEN&&process.env.TURNSTILE_SECRET_KEY&&process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&process.env.SESSION_SECRET&&process.env.ADMIN_TOTP_ENCRYPTION_KEY&&process.env.CRON_SECRET&&process.env.NEXT_PUBLIC_APP_URL);
    return NextResponse.json(
      {
        service: "karma-curated",
        status: ready?"ok":"configuration-required",
        database: "connected",
        schema: "ready"
      },
      {
        status: ready?200:503,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error(
      "[KARMA] Health check failed:",
      error
    );

    return NextResponse.json(
      {
        service: "karma-curated",
        status: "unavailable"
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }
}
