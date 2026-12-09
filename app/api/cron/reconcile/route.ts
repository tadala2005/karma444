import {queueRestockAlerts} from "@/lib/restock";
import {enqueueMail,sendQueuedMail} from "@/lib/mail";
import {
  NextResponse
} from "next/server";

import {
  prisma
} from "@/lib/db";

import {
  reconcileOrder
} from "@/lib/paychangu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret =
    process.env.CRON_SECRET;

  if (
    !secret ||
    req.headers.get("authorization") !==
      `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const orders = process.env.PAYCHANGU_SECRET_KEY && process.env.PAYCHANGU_MODE ?
      await prisma.order.findMany({
        where: {
          status: {
            in: [
              "PENDING",
              "FAILED"
            ]
          },

          createdAt: {
            lt: new Date(
              Date.now() - 5 * 60 * 1000
            ),
            gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          },

          OR: [{lastPaymentCheckAt:null},{lastPaymentCheckAt:{lt:new Date(Date.now()-10*60*1000)}}]
        },

        orderBy: [{lastPaymentCheckAt:{sort:"asc",nulls:"first"}},{createdAt:"asc"}],

        select: {
          reference: true
        },

        take: 4
      }):[];

    let reconciled = 0;
    let unresolved = 0;

    
    await Promise.all(orders.map(async order => {
      try {
        const claimed=await prisma.order.updateMany({where:{reference:order.reference,status:{in:["PENDING","FAILED"]},OR:[{lastPaymentCheckAt:null},{lastPaymentCheckAt:{lt:new Date(Date.now()-9*60*1000)}}]},data:{lastPaymentCheckAt:new Date()}});
        if(!claimed.count)return;
        await reconcileOrder(
          order.reference
        );

        reconciled++;

      } catch (error) {
        unresolved++;

        console.error(
          "[KARMA] Scheduled reconciliation:",
          order.reference,
          error
        );
      }
    }));

    const review=await prisma.order.findMany({where:{status:{in:["FAILED","PAID_REVIEW"]},createdAt:{gt:new Date(Date.now()-7*86400000)}},select:{id:true,reference:true,status:true,email:true},take:20,orderBy:{createdAt:"desc"}});
    for(const o of review){if(o.status==="FAILED")await enqueueMail(prisma,`failed-${o.id}`,o.email,"Karma payment update",`Order ${o.reference}: payment was not confirmed. Contact Karma before retrying if money was deducted.`);else if(process.env.ADMIN_ALERT_EMAIL)await enqueueMail(prisma,`review-${o.id}`,process.env.ADMIN_ALERT_EMAIL,"Karma payment requires review",`Review order ${o.reference} in the admin dashboard.`);}
    const restockQueued=process.env.RESEND_API_KEY&&process.env.EMAIL_FROM&&process.env.NEXT_PUBLIC_APP_URL?await queueRestockAlerts():0;
    const mail=await sendQueuedMail(8).catch(()=>({sent:0}));
    return NextResponse.json({
      ok: true, mailSent:mail.sent,restockQueued,
      checked: orders.length,
      reconciled,
      unresolved
    });

  } catch (error) {
    console.error(
      "[KARMA] Scheduled job failed:",
      error
    );

    return NextResponse.json(
      { error: "Reconciliation unavailable" },
      { status: 503 }
    );
  }
}
