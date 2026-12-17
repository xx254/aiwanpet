"use client";

import { useState } from "react";
import posthog from "posthog-js";

// "Reserve for $10" button. Starts a Stripe Checkout Session and sends the visitor there.
// variant "hero" is the compact button used on top of the hero photo.
export default function Reserve({ variant = "section" }: { variant?: "section" | "hero" }) {
  const hero = variant === "hero";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setBusy(true);
    setError("");
    posthog.capture("reserve_clicked", { variant });
    try {
      const res = await fetch("/api/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          distinct_id: posthog.get_distinct_id?.() || "",
          utm_source: new URLSearchParams(window.location.search).get("utm_source") || "",
          utm_medium: new URLSearchParams(window.location.search).get("utm_medium") || "",
          utm_campaign: new URLSearchParams(window.location.search).get("utm_campaign") || "",
          referrer: document.referrer ? new URL(document.referrer).hostname : "",
          landing_path: window.location.pathname,
          variant,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.url) {
        setError(data.error || "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      posthog.capture("reserve_checkout_started", { variant }, { transport: "sendBeacon" });
      window.location.href = data.url;
    } catch {
      setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className={hero ? "" : "w-full max-w-md"}>
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className={`${hero ? "text-base px-7 py-3.5 shadow-soft" : "w-full text-[15px] px-6 py-3.5"} bg-brand text-white font-medium rounded-full hover:bg-brand-dark transition-colors disabled:opacity-60`}
      >
        {busy ? "Opening checkout…" : hero ? "Reserve for $10, get $50 off" : "Reserve yours for $10"}
      </button>
      {error && (
        <p className={`mt-2 text-sm ${hero ? "text-white" : "text-brand-dark"}`} role="alert">
          {error}
        </p>
      )}
      {!hero && (
        <p className="mt-3 text-[13px] text-muted">
          Secure payment by Stripe. Fully refundable before launch.
        </p>
      )}
    </div>
  );
}
