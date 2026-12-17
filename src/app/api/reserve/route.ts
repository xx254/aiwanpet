// Creates a Stripe Checkout Session for the $10 pre-sale reservation and returns its URL.
// Uses Stripe's REST API directly, so no SDK dependency is needed.
// Needs STRIPE_SECRET_KEY (test key sk_test_… while testing, live key sk_live_… to take real money).

const PRICE_CENTS = 1000;

export async function POST(request: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return Response.json({ ok: false, error: "Reservations are not open yet." }, { status: 503 });
  }

  let email = "";
  const attribution: Record<string, string> = {};
  try {
    const body = await request.json();
    if (typeof body.email === "string") email = body.email.trim().toLowerCase();
    // Where the visitor came from, so a Stripe payment can be matched to a traffic source.
    for (const k of ["distinct_id", "utm_source", "utm_medium", "utm_campaign", "referrer", "landing_path", "variant"]) {
      if (typeof body[k] === "string" && body[k]) attribution[k] = body[k].slice(0, 200);
    }
  } catch {
    // email is optional; Checkout will ask for it
  }
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;

  const origin = new URL(request.url).origin;
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", `${origin}/reserve/thanks?session_id={CHECKOUT_SESSION_ID}`);
  form.set("cancel_url", `${origin}/#reserve`);
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(PRICE_CENTS));
  form.set("line_items[0][price_data][product_data][name]", "Aiwan shield pre-sale reservation");
  form.set(
    "line_items[0][price_data][product_data][description]",
    "$10 reserves your place and gets you $50 off when the Aiwan shield launches. Fully refundable before launch.",
  );
  form.set("line_items[0][price_data][product_data][images][0]", `${origin}/product/panda-front.jpg`);
  form.set("custom_text[submit][message]", "Fully refundable any time before launch. Questions? raison@aiwanpet.com");
  form.set("payment_intent_data[description]", "Aiwan pre-sale reservation");
  form.set("payment_intent_data[statement_descriptor]", "AIWAN PRESALE");
  form.set("metadata[kind]", "presale-reservation");
  for (const [k, v] of Object.entries(attribution)) form.set(`metadata[${k}]`, v);
  if (validEmail) form.set("customer_email", email);

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.url !== "string") {
    console.error("reserve: stripe checkout failed", res.status, data?.error?.message);
    return Response.json({ ok: false, error: "Could not start checkout. Please try again." }, { status: 502 });
  }
  return Response.json({ ok: true, url: data.url });
}
