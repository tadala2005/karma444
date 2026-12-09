"use client";

import {
  useEffect,
  useRef,
  useState
} from "react";

import Link from "next/link";

import {
  CheckCircle2,
  Clock3,
  AlertCircle,
  RotateCcw,
  ArrowRight
} from "lucide-react";

import {
  money
} from "@/lib/format";

import {
  deliveryLabel
} from "@/lib/delivery";

import { useCart } from "./cart-store";

type Order = {
  reference: string;
  status: string;
  total: number;
  createdAt: string;

  physical: boolean;
  deliveryMethod: string;
  deliveryOther?: string | null;
  deliveryQuotedSeparately: boolean;
  shippingFee?: number|null;
  discountAmount?:number;refundStatus?:string|null;
  fulfilment?: {courier:string|null;trackingReference:string|null;deliveryQuote:number|null;note:string|null;updatedAt:string|null}|null;

  items: {
    id: string;
    title: string;
    quantity: number;
    subtotal: number;
    kind?: "PRODUCT" | "TICKET";
    size?: string | null;
    color?: string | null;
  }[];
};

const paidStatuses = [
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED"
];

export function OrderStatus({
  reference
}: {
  reference: string;
}) {
  const [order, setOrder] =
    useState<Order | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [verifying, setVerifying] =
    useState(false);

  const firstCheck = useRef(false);


  async function load() {
    if (!reference) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(
          reference
        )}`,
        {
          cache: "no-store"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
          "Order unavailable"
        );
      }

      setOrder(data.order);
      setError("");

      if (paidStatuses.includes(data.order.status)) void useCart.getState().load();

    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Order unavailable"
      );

    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    setVerifying(true);
    setError("");

    try {
      const response = await fetch(
        "/api/payment/verify",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            reference
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
          "Verification failed"
        );
      }

      await load();

    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Payment verification unavailable"
      );

    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    firstCheck.current = false;
    void load();
  }, [reference]);

  useEffect(() => {
    if (
      order?.status !== "PENDING" ||
      firstCheck.current
    ) {
      return;
    }

    firstCheck.current = true;

    const timer = setTimeout(
      () => void verify(),
      1500
    );

    return () => clearTimeout(timer);
  }, [order?.status, reference]);

  if (!reference) {
    return (
      <main className="main-container empty-state">
        <h1>ORDER NOT FOUND.</h1>

        <Link
          href="/shop"
          className="btn dark"
        >
          EXPLORE SHOP
        </Link>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="main-container empty-state">
        <h1>FINDING YOUR ORDER...</h1>
      </main>
    );
  }

  return (
    <main className="main-container order-page">
      <p className="eyebrow">
        YOUR ORDER / {reference}
      </p>

      {!order&&<Link href="/order/lookup" className="btn outline">FIND GUEST ORDER</Link>}
      {order ? (
        <>
          <div className="order-hero">
            {paidStatuses.includes(
              order.status
            ) ? (
              <CheckCircle2 size={46} />
            ) : order.status === "PENDING" ? (
              <Clock3 size={46} />
            ) : (
              <AlertCircle size={46} />
            )}

            <h1>
              {order.status === "PENDING"
                ? "PAYMENT PENDING."
                : order.status === "PAID_REVIEW"
                  ? "PAYMENT RECEIVED."
                  : order.status === "FAILED"
                    ? "PAYMENT NOT COMPLETED."
                    : paidStatuses.includes(
                        order.status
                      )
                      ? "YOUR KARMA IS COMING."
                      : order.status.replace(
                          /_/g,
                          " "
                        )}
            </h1>

            <p>
              {order.status === "PAID_REVIEW"
                ? "Payment was verified, but this order requires manual review. Do not pay again. Karma Curated will contact you."
                : order.status === "PENDING"
                  ? "Payment has not been confirmed yet. Please check your payment status."
                  : "Keep this order reference for support and tracking."}
            </p>
          </div>

          <div className="order-receipt">
            <p className="eyebrow">
              ORDER RECEIPT
            </p>

            {order.items.map(item => (
              <div
                className="summary-row"
                key={item.id}
              >
                <span>
                  {item.title}

                  {(item.size || item.color) &&
                    ` (${[
                      item.size,
                      item.color
                    ]
                      .filter(Boolean)
                      .join(" / ")})`}

                  {" × "}
                  {item.quantity}
                </span>

                <b>
                  {money(item.subtotal)}
                </b>
              </div>
            ))}

            {order.physical && order.shippingFee!=null && <div className="summary-row"><span>Delivery included</span><b>{money(order.shippingFee)}</b></div>}
            {!!order.discountAmount&&<div className="summary-row"><span>Promotion discount</span><b>−{money(order.discountAmount)}</b></div>}
            <div className="summary-total">
              <span>TOTAL PAID / PAYABLE</span>

              <b>{money(order.total)}</b>
            </div>

            {order.physical && (
              <>
                <div className="summary-row">
                  <span>
                    Preferred delivery
                  </span>

                  <b>
                    {deliveryLabel(
                      order.deliveryMethod,
                      order.deliveryOther
                    )}
                  </b>
                </div>

                {order.deliveryQuotedSeparately && (
                  <p
                    className="subtle"
                    style={{
                      fontSize: 12,
                      lineHeight: 1.7,
                      marginTop: 12
                    }}
                  >
                    Delivery is not included
                    in the amount paid online.
                    Karma Curated will confirm
                    the delivery fee separately
                    before dispatch.
                  </p>
                )}
              </>
            )}

            {order.refundStatus&&<p role="status">Return / refund case: {order.refundStatus}</p>}
            {order.physical && order.fulfilment && <section className="fulfilment-status" aria-label="Delivery tracking">
              <h3>DELIVERY & COLLECTION</h3>
              {order.fulfilment.courier && <p>Assigned courier: <strong>{order.fulfilment.courier}</strong></p>}
              {order.fulfilment.trackingReference && <p>Tracking reference: <strong>{order.fulfilment.trackingReference}</strong></p>}
              {order.deliveryQuotedSeparately && order.fulfilment.deliveryQuote !== null && <p>Separate delivery quote: <strong>{money(order.fulfilment.deliveryQuote)}</strong>. Not included in the online payment.</p>}
              {order.fulfilment.note && <p>{order.fulfilment.note}</p>}
              {order.fulfilment.updatedAt ? <small>Updated {new Date(order.fulfilment.updatedAt).toLocaleDateString("en-GB",{timeZone:"Africa/Blantyre"})}</small> : <p>Awaiting fulfilment details from Karma.</p>}
            </section>}
            <div className="summary-row">
              <span>ORDER STATUS</span>

              <b>
                {order.status.replace(
                  /_/g,
                  " "
                )}
              </b>
            </div>
          </div>

          {paidStatuses.includes(order.status) && order.items.some(item=>item.kind==="TICKET") && <Link className="btn dark" href={`/order/tickets?ref=${encodeURIComponent(order.reference)}`}>VIEW DIGITAL TICKETS</Link>}
          {[
            "PENDING",
            "FAILED"
          ].includes(order.status) && (
            <button
              type="button"
              className="btn dark"
              disabled={verifying}
              onClick={verify}
            >
              <RotateCcw size={16} />

              {verifying
                ? "VERIFYING..."
                : "CHECK PAYMENT STATUS"}
            </button>
          )}
        </>
      ) : (
        <div className="error-msg">
          {error || "Order unavailable"}
        </div>
      )}

      {error && order && (
        <p
          className="error-msg"
          role="alert"
        >
          {error}
        </p>
      )}

      <Link
        href="/shop"
        className="plain-back"
      >
        EXPLORE MORE
        <ArrowRight size={17} />
      </Link>
    </main>
  );
}
