import {parseDeliveryRates} from "@/lib/delivery-pricing";
import { CheckoutForm } from "@/components/checkout-form";
import { paymentMode } from "@/lib/commerce";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout"
};

export default function Page() {
  return (
    <CheckoutForm mode={paymentMode()} deliveryRates={parseDeliveryRates(process.env.KARMA_DELIVERY_RATES)} />
  );
}
