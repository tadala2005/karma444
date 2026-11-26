import { CheckoutForm } from "@/components/checkout-form";
import { paymentMode } from "@/lib/commerce";
import { sessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout — Karma Curated"
};

export default async function Page() {
  const user = await sessionUser();
  if (!user) redirect("/login?next=%2Fcheckout");
  return (
    <CheckoutForm mode={paymentMode()} />
  );
}
