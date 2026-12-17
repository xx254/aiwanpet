import Link from "next/link";
import type { Metadata } from "next";
import ThanksTracker from "./ThanksTracker";

export const metadata: Metadata = {
  title: "You're in",
  robots: { index: false },
};

// Only reports a purchase when Stripe confirms this Checkout Session is really paid.
async function paidAmount(sessionId: string | undefined): Promise<number | null> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null;
  try {
    const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    const data = await res.json();
    return res.ok && data.payment_status === "paid" ? (data.amount_total ?? 0) / 100 : null;
  } catch {
    return null;
  }
}

export default async function ReserveThanks({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  const amount = await paidAmount(session_id);
  return (
    <section className="max-w-xl mx-auto px-5 py-24 text-center">
      {amount !== null && session_id && <ThanksTracker sessionId={session_id} amount={amount} />}
      <h1 className="text-4xl font-semibold tracking-tight mb-4">You&apos;re on the list.</h1>
      <p className="text-muted leading-relaxed mb-3">
        Thank you. Your $10 reservation is in, and it comes off as $50 when the Aiwan
        shield launches. Stripe will email your receipt.
      </p>
      <p className="text-muted leading-relaxed mb-8">
        Changed your mind? Reply to that receipt or write to raison@aiwanpet.com and
        we&apos;ll refund you in full before launch.
      </p>
      <Link
        href="/"
        className="inline-block bg-brand text-white text-sm font-medium px-6 py-3 rounded-full hover:bg-brand-dark transition-colors"
      >
        Back to Aiwan
      </Link>
    </section>
  );
}
