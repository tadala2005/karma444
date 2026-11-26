"use client";

import Link from "next/link";

import {
  useEffect,
  useState
} from "react";

import {
  Trash2,
  ArrowRight,
  ArrowLeft,
  Minus,
  Plus
} from "lucide-react";

import {
  useCart
} from "./cart-store";

import {
  money
} from "@/lib/format";

import type {
  PaymentMode
} from "@/lib/commerce";

export function CartPage({
  mode
}: {
  mode: PaymentMode;
}) {
  const {
    items,
    remove,
    quantity
  } = useCart();
  const cartError = useCart(state => state.error);
  const cartReady = useCart(state => state.ready);

  const [mounted, setMounted] =
    useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const total = items.reduce(
    (sum, item) =>
      sum +
      item.unitPrice *
      item.quantity,
    0
  );

  const physical = items.some(
    item => item.kind === "PRODUCT"
  );
  const hasUnavailableItems = items.some(item => item.unavailable);

  if (!mounted || !cartReady) {
    return (
      <main className="main-container page-pad">
        <h1 className="page-title">
          YOUR BAG.
        </h1>
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="main-container empty-state">
        {cartError && <p className="error-msg" role="status">{cartError}</p>}
        <p className="eyebrow">
          NOTHING IN HERE YET
        </p>

        <h1>
          THE BAG IS
          <br />
          WAITING.
        </h1>

        <p>
          Find something worth wearing
          or experiencing.
        </p>

        <div className="inline-links">
          <Link
            href="/shop"
            className="btn dark"
          >
            EXPLORE THE DROP
          </Link>

          <Link
            href="/events"
            className="btn outline"
          >
            DISCOVER EVENTS
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="main-container page-pad">
      <p className="eyebrow">
        YOUR SELECTION / {items.length} ITEMS
      </p>

      <h1 className="page-title">
        YOUR BAG
        <span className="accent-dot">.</span>
      </h1>

      <div className="cart-layout">
        <div className="cart-items">
          {cartError && <p className="error-msg" role="status">{cartError}</p>}
          {items.map(item => (
            <div
              className="cart-item"
              key={[
                item.kind,
                item.id,
                item.size || "",
                item.color || ""
              ].join("-")}
            >
              <img
                src={item.image}
                alt={item.title}
              />

              <div className="cart-item-info">
                <span className="eyebrow">
                  {item.kind === "TICKET"
                    ? "EVENT TICKET"
                    : "KARMA CURATED MERCH"}
                </span>

                <h3>{item.title}</h3>

                {item.unavailable && (
                  <p className="error-msg" role="status">
                    This item is no longer available. Remove it or update the selection before checkout.
                  </p>
                )}

                {(item.size || item.color) && (
                  <small>
                    {[
                      item.size &&
                        `SIZE: ${item.size}`,
                      item.color &&
                        `COLOR: ${item.color}`
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                )}

                <b>
                  {money(item.unitPrice)}
                </b>

                <div className="inline-qty">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={
                      item.quantity <= 1
                    }
                    onClick={() =>
                      quantity(
                        item.id,
                        item.kind,
                        item.size,
                        item.color,
                        item.quantity - 1
                      )
                    }
                  >
                    <Minus size={14} />
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={
                      item.quantity >= 10
                    }
                    onClick={() =>
                      quantity(
                        item.id,
                        item.kind,
                        item.size,
                        item.color,
                        item.quantity + 1
                      )
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="remove-item"
                aria-label="Remove item"
                onClick={() =>
                  remove(
                    item.id,
                    item.kind,
                    item.size,
                    item.color
                  )
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          <Link
            href="/shop"
            className="plain-back"
          >
            <ArrowLeft size={16} />
            CONTINUE SHOPPING
          </Link>
        </div>

        <aside className="checkout-summary">
          <p className="eyebrow">
            CHECKOUT SUMMARY
          </p>

          <h2>THE TOTAL.</h2>

          <div className="summary-row">
            <span>Items subtotal</span>
            <b>{money(total)}</b>
          </div>

          {physical && (
            <div className="summary-row">
              <span>Delivery</span>
              <span>Quoted separately</span>
            </div>
          )}

          <div className="summary-total">
            <span>
              {physical
                ? "ITEMS TOTAL"
                : "TOTAL"}
            </span>

            <b>{money(total)}</b>
          </div>

          {hasUnavailableItems ? (
            <div className="error-msg" role="status">
              Update or remove unavailable items before checkout.
            </div>
          ) : mode === "disabled" ? (
            <div className="error-msg">
              Online checkout is not
              available yet. Your bag
              will remain saved in this browser.
            </div>
          ) : (
            <Link
              className="btn orange fill"
              href="/checkout"
            >
              {mode === "test"
                ? "CONTINUE TO TEST CHECKOUT"
                : "CONTINUE TO CHECKOUT"}

              <ArrowRight size={18} />
            </Link>
          )}

          {physical && (
            <p
              className="subtle"
              style={{
                marginTop: 18,
                fontSize: 12,
                lineHeight: 1.7
              }}
            >
              A preferred courier or pickup
              option is selected at checkout.
              Delivery fees are not included
              in the online total.
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}
