"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

// Fires one "reserve_completed" event per paid Checkout Session (page reloads don't repeat it).
export default function ThanksTracker({ sessionId, amount }: { sessionId: string; amount: number }) {
  useEffect(() => {
    const key = `aiwan_reserve_${sessionId}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // storage blocked: fall through and capture anyway
    }
    posthog.capture("reserve_completed", { session_id: sessionId, amount });
  }, [sessionId, amount]);
  return null;
}
