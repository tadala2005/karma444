import Link from "next/link";
import {FulfilmentForm} from "@/components/fulfilment-form";
import {confirmedSalesStatuses} from "@/lib/creator-core";

import {
  redirect
} from "next/navigation";

import {
  requireAdmin
} from "@/lib/auth";

import { prisma } from "@/lib/db";

import {
  dateLabel,
  money
} from "@/lib/format";

import {
  deliveryLabel
} from "@/lib/delivery";

import {
  AdminOrderAction
} from "@/components/admin-operations";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Delivery Management"
};

export default async function Page() {
  const user = await requireAdmin("support");

  if (!user) {
    redirect(
      "/login?next=/admin/deliveries"
    );
  }

  const orders =
    await prisma.order.findMany({
      where: {
        deliveryMethod: {
          not: "NONE"
        }
      },

      include: {
        items: {select:{id:true,title:true,quantity:true,size:true,color:true,kind:true}}
      },

      orderBy: {
        createdAt: "desc"
      },

      take: 100
    });

  return (
    <main className="main-container page-pad admin-page">
      <p className="eyebrow">
        KARMA CURATED / FULFILLMENT
      </p>

      <h1 className="page-title">
        DELIVERIES
        <span className="accent-dot">.</span>
      </h1>

      <p className="admin-intro">
        Review customer delivery preferences,
        confirm courier availability,
        agree delivery fees and manage fulfillment.
        A selected courier is not an automatic
        dispatch booking.
      </p>

      <div className="inline-links">
        <Link
          href={user.adminPermissions.length?"/admin/operations":"/admin"}
          className="btn dark"
        >
          BACK TO CONTROL ROOM
        </Link>
      </div>

      <section className="admin-table-section">
        <h2>DELIVERY ORDERS</h2>

        <div className="admin-table-wrap">
          <table className="admin-responsive-table" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">ORDER</th>
                <th role="columnheader" scope="col">CUSTOMER</th>
                <th role="columnheader" scope="col">DELIVERY</th>
                <th role="columnheader" scope="col">ITEMS</th>
                <th role="columnheader" scope="col">PAYMENT / ORDER</th>
                <th role="columnheader" scope="col">FULFILLMENT</th>
              </tr>
            </thead>

            <tbody role="rowgroup">
              {orders.map(order => (
                <tr role="row" key={order.id}>
                  <td role="cell" data-label="Order">
                    <strong>{order.reference}</strong>

                    <br />

                    <small>
                      {dateLabel(order.createdAt)}
                    </small>
                  </td>

                  <td role="cell" data-label="Customer">
                    <strong>{order.name}</strong>

                    <br />

                    <small>{order.email}</small>

                    <br />

                    <small>{order.phone}</small>
                  </td>

                  <td role="cell" data-label="Delivery">
                    <strong>
                      {deliveryLabel(
                        order.deliveryMethod,
                        order.deliveryOther
                      )}
                    </strong>

                    <br />

                    <small>{order.city}</small>

                    <br />

                    <small>{order.address}</small>

                    {order.deliveryNotes && (
                      <p
                        style={{
                          fontSize: 11,
                          marginTop: 8,
                          maxWidth: 240
                        }}
                      >
                        {order.deliveryNotes}
                      </p>
                    )}
                  </td>

                  <td role="cell" data-label="Items">
                    {order.items.map(item => (
                      <small
                        key={item.id}
                        style={{
                          display: "block",
                          marginBottom: 7
                        }}
                      >
                        {item.quantity} × {item.title}
                        {item.size || item.color
                          ? ` — ${[
                              item.size,
                              item.color
                            ]
                              .filter(Boolean)
                              .join(" / ")}`
                          : ""}
                      </small>
                    ))}
                  </td>

                  <td role="cell" data-label="Payment / order">
                    <b>{money(order.total)}</b>

                    <br />

                    <small>{order.status}</small>

                    <br />

                    <small>
                      {order.shippingFee===null?"Delivery quoted separately":`Delivery included: ${money(order.shippingFee)}`}
                    </small>
                  </td>

                  <td role="cell" data-label="Fulfilment">
                    <AdminOrderAction
                      id={order.id}
                      status={order.status}
                    />
                    {confirmedSalesStatuses.some(s=>s===order.status) && order.items.some(i=>i.kind==="PRODUCT") && <details><summary>Delivery details</summary><FulfilmentForm key={order.updatedAt.toISOString()} id={order.id} version={order.updatedAt.toISOString()} courier={order.dispatchCourier} trackingReference={order.trackingReference} deliveryQuote={order.deliveryQuote} shippingFee={order.shippingFee} note={order.fulfilmentNote}/></details>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {orders.length === 0 && (
          <p className="subtle">
            No merchandise delivery
            preferences have been recorded yet.
          </p>
        )}
      </section>
    </main>
  );
}
